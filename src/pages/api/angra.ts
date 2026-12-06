import type { APIRoute } from "astro";
import nodemailer from "nodemailer";
import { SMTP_PASS, SMTP_USER } from "astro:env/server";
import { CONTACT_EMAIL, SELLER } from "../../config/site";

export const prerender = false;

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const clean = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/**
 * The withdrawal function (distansavtalslagen 2 kap. 10 a §): the buyer has confirmed that they withdraw.
 * Tove gets the message; the buyer gets a receipt stating when it came in. Both from her Gmail.
 */
export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "Ogiltig förfrågan." });
  }
  // A field people never see: only a bot fills it in. It is told all went well, and nothing is sent.
  if (clean(body.website, 200)) return json(200, { ok: true });

  const name = clean(body.name, 200);
  const email = clean(body.email, 200);
  const order = clean(body.order, 1000);
  if (!name || !order || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(400, { error: "Fyll i namn, e-post och kvittonummer (eller vad du köpte)." });
  }
  if (!SMTP_USER || !SMTP_PASS) {
    return json(500, { error: `Det gick inte att skicka härifrån just nu. Skriv till ${CONTACT_EMAIL} att du ångrar köpet.` });
  }

  const received = new Date().toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "long", timeStyle: "short" });
  const from = `"${SELLER.name}" <${SMTP_USER}>`;
  const mail = nodemailer.createTransport({ service: "gmail", auth: { user: SMTP_USER, pass: SMTP_PASS } });

  try {
    await mail.sendMail({
      from,
      to: CONTACT_EMAIL,
      replyTo: email,
      subject: `Ångrat köp: ${name}`,
      text: `${name} (${email}) ångrar sitt köp.\n\nKvittonummer eller vad som köptes:\n${order}\n\nMottaget ${received}.\nSvara på det här mejlet så går svaret till ${name}.`,
    });
    await mail.sendMail({
      from,
      to: email,
      replyTo: CONTACT_EMAIL,
      subject: "Mottagningsbevis: du har ångrat ditt köp",
      text: [
        `Hej ${name},`,
        `Jag har tagit emot att du ångrar ditt köp. Mottaget ${received}.`,
        `Det gäller: ${order}`,
        `Skicka tillbaka smycket inom 14 dagar, oanvänt och väl förpackat, till:\n${SELLER.name}\n${SELLER.address.replace(", ", "\n")}\n\nReturfrakten betalar du.`,
        "Hämtade du smycket i Järna kan du lämna tillbaka det där också. Svara på mejlet så bestämmer vi var.",
        "Du får tillbaka pengarna inom 14 dagar, när smycket har kommit fram. Har du frågor, svara på det här mejlet.",
        `${SELLER.name}`,
      ].join("\n\n"),
    });
  } catch (error) {
    console.error("[angra]", error);
    return json(502, { error: `Det gick inte att skicka. Försök igen, eller skriv till ${CONTACT_EMAIL} att du ångrar köpet.` });
  }
  return json(200, { ok: true, received });
};
