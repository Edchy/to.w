import type { APIRoute } from "astro";
import Stripe from "stripe";
import { STRIPE_SECRET_KEY } from "astro:env/server";
import { shop } from "../../config/shop";

export const prerender = false;

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

/**
 * What the thank-you page needs to know about a paid order: is it sent, or fetched in Järna?
 * Nothing about the buyer is given out; the session's id is the one Stripe put in the page's address.
 */
export const GET: APIRoute = async ({ url }) => {
  const id = url.searchParams.get("session_id") ?? "";
  if (!/^cs_(test|live)_\w+$/.test(id) || !STRIPE_SECRET_KEY) return json(400, { error: "Ogiltig förfrågan." });
  try {
    const session = await new Stripe(STRIPE_SECRET_KEY).checkout.sessions.retrieve(id, { expand: ["shipping_cost.shipping_rate"] });
    const rate = session.shipping_cost?.shipping_rate;
    return json(200, { pickup: typeof rate === "object" && rate?.display_name === shop.pickup.label });
  } catch {
    return json(404, { error: "Beställningen hittades inte." });
  }
};
