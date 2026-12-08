import type { APIRoute } from "astro";
import Stripe from "stripe";
import { STRIPE_SECRET_KEY } from "astro:env/server";
import { getProducts, isPurchasable } from "../../lib/catalog";
import { isOneSize, shop, sizeLabel } from "../../config/shop";
import { CONTACT_EMAIL } from "../../config/site";

export const prerender = false;

type RequestLine = { id: unknown; size: unknown; qty: unknown; chain?: unknown };

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/**
 * Creates a Stripe Checkout session from the cart.
 * The browser only says WHAT it wants (id, size, quantity); names and prices come from the catalog here.
 */
export const POST: APIRoute = async ({ request, url }) => {
  // The arrow back on Stripe's page leads to the page the visitor came from; the cart is still in their browser.
  const referer = request.headers.get("referer") ?? "";
  const back = URL.canParse(referer) && new URL(referer).origin === url.origin ? new URL(referer).pathname : "/smycken/";
  let lines: RequestLine[];
  try {
    const body = await request.json();
    lines = Array.isArray(body?.items) ? body.items : [];
  } catch {
    return json(400, { error: "Ogiltig förfrågan." });
  }
  if (lines.length === 0 || lines.length > 20) return json(400, { error: "Varukorgen är tom." });

  const products = await getProducts();
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];

  for (const line of lines) {
    const product = products.find((p) => p.slug === line.id);
    const qty = Number(line.qty);
    if (!product || !isPurchasable(product)) return json(400, { error: "En vara finns inte längre." });
    if (typeof line.size !== "string" || !product.sizes.includes(line.size)) {
      return json(400, { error: `Ogiltig storlek för ${product.title}.` });
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > shop.maxQuantity) return json(400, { error: "Ogiltigt antal." });
    // With its chain: only where the piece has one; its price, like the piece's, from the catalog.
    const chain = line.chain === true ? product.chain : undefined;
    if (line.chain === true && !chain) return json(400, { error: `${product.title} säljs utan kedja.` });
    const name = [product.title, isOneSize(product.sizes) ? "" : sizeLabel(line.size), chain ? `med ${chain.label}` : ""].filter(Boolean).join(" — ");

    lineItems.push({
      quantity: qty,
      price_data: {
        currency: shop.currency,
        unit_amount: (product.price! + (chain?.price ?? 0)) * 100,
        product_data: {
          name,
          metadata: { slug: product.slug, size: line.size, chain: chain ? chain.label : "" },
        },
      },
    });
  }

  const secret = STRIPE_SECRET_KEY;
  if (!secret) return json(500, { error: "Kassan är inte konfigurerad (STRIPE_SECRET_KEY saknas)." });

  const stripe = new Stripe(secret);
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "sv",
      line_items: lineItems,
      shipping_address_collection: { allowed_countries: [...shop.shipToCountries] },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: shop.shipping.label,
            fixed_amount: { amount: shop.shipping.amount * 100, currency: shop.currency },
          },
        },
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: shop.pickup.label,
            fixed_amount: { amount: 0, currency: shop.currency },
          },
        },
      ],
      phone_number_collection: { enabled: true },
      // Discount codes are made in Stripe's dashboard (a coupon, then a code for it).
      allow_promotion_codes: true,
      custom_text: {
        shipping_address: { message: `Utanför Sverige? Skriv till ${CONTACT_EMAIL} så löser vi frakten.` },
        submit: { message: `Genom att betala godkänner du [köpvillkoren](${url.origin}/villkor/).` },
      },
      success_url: `${url.origin}/kassa/tack/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${url.origin}${back}`,
    });
    return json(200, { url: session.url });
  } catch (error) {
    console.error("[checkout]", error);
    return json(502, { error: "Kunde inte starta kassan. Försök igen om en stund." });
  }
};
