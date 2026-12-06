import type { APIRoute } from "astro";
import { CONTACT_EMAIL } from "../../config/site";
import { getProducts } from "../../lib/catalog";
import { canSend, send } from "../../lib/mail";
import { signupMail, waitlistMail } from "../../lib/waitlistMail";

export const prerender = false;

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const clean = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** A sold-out piece's waitlist: the signup to Tove's Gmail, a confirmation to the address. */
export const POST: APIRoute = async ({ request, url }) => {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "Ogiltig förfrågan." });
  }
  // A field people never see: only a bot fills it in. It is told all went well, and nothing is sent.
  if (clean(body.website, 200)) return json(200, { ok: true });

  const email = clean(body.email, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: "Skriv en e-postadress." });
  const piece = (await getProducts()).find((p) => p.slug === clean(body.piece, 100) && p.slutsald);
  if (!piece) return json(400, { error: "Det här smycket har ingen väntelista." });
  if (!canSend()) return json(500, { error: `Det gick inte att skicka just nu. Skriv till ${CONTACT_EMAIL} i stället.` });

  const received = new Date().toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "long", timeStyle: "short" });
  const signup = { email, title: piece.title, slug: piece.slug, received, origin: url.origin };
  try {
    await send({ to: CONTACT_EMAIL, reply_to: email, ...waitlistMail(signup) });
    await send({ to: email, reply_to: CONTACT_EMAIL, ...signupMail(signup) });
  } catch (error) {
    console.error("[vantelista]", error);
    return json(502, {
      error: `Det gick inte att skicka. Försök igen, eller skriv till ${CONTACT_EMAIL}.`,
      detail: error instanceof Error ? error.message.slice(0, 300) : "",
    });
  }
  return json(200, { ok: true });
};
