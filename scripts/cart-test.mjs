// The cart and the checkout, end to end up to Stripe (npm run dev, then npm run test:cart).
// In the browser: add (with a size, and a pendant with its chain), change the number, the cap,
// remove, the count in the header, a reload, two tabs, the checkout's return pages. On the server: the
// checkout API refuses anything it shouldn't take. With STRIPE_SECRET_KEY (a test key) in .env, "Till
// kassan" must end on Stripe's checkout; without one, it must say the checkout isn't set up.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:4400";
const hasKey = (() => {
  try {
    return /^STRIPE_SECRET_KEY=sk_test_/m.test(readFileSync(".env", "utf8"));
  } catch {
    return false;
  }
})();
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
const errors = [];
// The dev server's own toolbar can fail to load right after a restart: not the site's.
page.on("pageerror", (e) => !/node_modules\/\.vite\//.test(e.message) && errors.push(e.message));

const cart = () => page.evaluate(() => JSON.parse(localStorage.getItem("tw-cart-v1") ?? "[]"));
const headerCount = () => page.locator(".header__cart [data-cart-count]").textContent();
const drawer = page.locator("dialog[open]").filter({ has: page.locator("[data-cart-checkout]") });

// 1. A ring, with a size.
await page.goto(`${BASE}/smycken/berg/`, { waitUntil: "networkidle" });
await page.evaluate(() => localStorage.removeItem("tw-cart-v1"));
await page.reload({ waitUntil: "networkidle" });
await page.locator(".buy__btn").click();
check("a ring without a size isn't added", (await cart()).length === 0);
const size = page.locator('input[type="radio"]').first();
await size.check({ force: true });
await page.locator(".buy__btn").click();
await page.waitForTimeout(400);
const afterRing = await cart();
check("a ring with a size is added", afterRing.length === 1 && afterRing[0].id === "berg" && afterRing[0].qty === 1, JSON.stringify(afterRing));
check("the cart opens", await drawer.isVisible());
check("the header counts 1", (await headerCount())?.trim() === "1");

// 2. More, the cap, fewer, remove.
const inc = drawer.locator("[data-inc]").first();
for (let i = 0; i < 6; i++) await inc.click({ force: true });
check("the number stops at 5", (await cart())[0].qty === 5, JSON.stringify(await cart()));
check("+ is disabled at 5", await inc.isDisabled());
await drawer.locator("[data-dec]").first().click();
check("− takes one off", (await cart())[0].qty === 4);
const total = await drawer.innerText();
check("the sum is 4 × 950 kr, shipping not counted (chosen in the checkout)", /3\s?800 kr/.test(total), total.replace(/\s+/g, " ").slice(-80));
await drawer.locator("[data-cart-close]").click();

// 3. A pendant (one size), with its chain: the price shown is the two together.
await page.goto(`${BASE}/smycken/m%C3%A5ne/`, { waitUntil: "networkidle" });
const shown = () => page.locator(".buy [data-price]").textContent();
check("the pendant shows its own price first", /^400\s?kr$/.test((await shown())?.trim() ?? ""), await shown());
await page.locator('input[name="chain"][value="1"]').check({ force: true });
check("with the chain the price shown is both", /^600\s?kr$/.test((await shown())?.trim() ?? ""), await shown());
await page.locator(".buy__btn").click();
await page.waitForTimeout(400);
const both = await cart();
check("the pendant is added with its chain", both.some((l) => l.id === "måne" && l.size === "one size" && l.chain === true), JSON.stringify(both));
check("the cart prices it with the chain", /600\s?kr/i.test(await drawer.innerText()));
check("the header counts 5", (await headerCount())?.trim() === "5");
await drawer.locator("[data-cart-close]").click();

// 4. Kept over a reload, and seen in a second tab.
await page.reload({ waitUntil: "networkidle" });
check("the cart survives a reload", (await cart()).length === 2);
const other = await context.newPage();
await other.goto(`${BASE}/om/`, { waitUntil: "networkidle" });
await page.evaluate(() => {
  const lines = JSON.parse(localStorage.getItem("tw-cart-v1"));
  lines.find((l) => l.id === "berg").qty = 2;
  localStorage.setItem("tw-cart-v1", JSON.stringify(lines));
  dispatchEvent(new CustomEvent("cart:change"));
});
await other.waitForTimeout(500);
check("another tab sees the change", (await other.locator(".header__cart [data-cart-count]").textContent())?.trim() === "3");
await other.close();

// 5. To the checkout.
await page.locator(".header__cart").click();
const [response] = await Promise.all([
  page.waitForResponse((r) => r.url().includes("/api/checkout")),
  drawer.locator("[data-cart-checkout]").click(),
]);
const sent = JSON.parse(response.request().postData() ?? "{}");
check("the browser sends only id, size, number (and the chain)", sent.items?.every((i) => ["id,qty,size", "chain,id,qty,size"].includes(Object.keys(i).sort().join())), JSON.stringify(sent));
if (hasKey) {
  await page.waitForURL(/checkout\.stripe\.com/, { timeout: 15000 }).catch(() => {});
  check("Till kassan ends on Stripe's checkout", page.url().includes("checkout.stripe.com"), page.url());
} else {
  const body = await response.json();
  check("without a key the API says the checkout isn't set up", response.status() === 500 && /STRIPE_SECRET_KEY/.test(body.error ?? ""), JSON.stringify(body));
  await page.waitForTimeout(400);
  const shown = await drawer.locator("[data-cart-error]").textContent();
  check("the cart shows the error and the button works again", /Kassan/.test(shown ?? "") && !(await drawer.locator("[data-cart-checkout]").isDisabled()), shown ?? "");
}

// 6. The return page: paid (with a session) empties the cart.
await page.goto(`${BASE}/kassa/tack/`, { waitUntil: "networkidle" });
check("thank-you without a session: the cart is kept", (await cart()).length === 2);
await page.goto(`${BASE}/kassa/tack/?session_id=cs_test_x`, { waitUntil: "networkidle" });
check("thank-you from Stripe: the cart is emptied", (await cart()).length === 0);

// 7. The API refuses what it shouldn't take (prices are never read from the browser).
const post = (body) =>
  page.request.post(`${BASE}/api/checkout/`, { data: body, headers: { "content-type": "application/json" } }).then(async (r) => ({ status: r.status(), body: await r.json().catch(() => ({})) }));
const refused = [
  ["an empty cart", { items: [] }],
  ["a piece that doesn't exist", { items: [{ id: "finns-inte", size: "17", qty: 1 }] }],
  ["a size the piece doesn't come in", { items: [{ id: "berg", size: "99", qty: 1 }] }],
  ["a ring with no size", { items: [{ id: "berg", qty: 1 }] }],
  ["a chain with a piece that has none", { items: [{ id: "berg", size: "17", qty: 1, chain: true }] }],
  ["0 of something", { items: [{ id: "berg", size: "17", qty: 0 }] }],
  ["6 of something (over the cap)", { items: [{ id: "berg", size: "17", qty: 6 }] }],
  ["1.5 of something", { items: [{ id: "berg", size: "17", qty: 1.5 }] }],
  ["21 lines", { items: Array.from({ length: 21 }, () => ({ id: "berg", size: "17", qty: 1 })) }],
  ["not JSON at all", "x"],
];
for (const [name, body] of refused) {
  const r = await post(body);
  check(`refuses ${name}`, r.status === 400, `${r.status} ${r.body.error ?? ""}`);
}
const priced = await post({ items: [{ id: "berg", size: "17", qty: 1, price: 1 }] });
check("a price sent along is ignored (the request passes the checks)", hasKey ? priced.status === 200 : priced.status === 500, `${priced.status} ${priced.body.error ?? priced.body.url ?? ""}`);

check("no script errors", errors.length === 0, errors.join(" | "));
await browser.close();

for (const r of results) console.log(`${r.ok ? "✓" : "✗"} ${r.name}${r.ok || !r.detail ? "" : `  (${r.detail})`}`);
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} passed${hasKey ? "" : " (no Stripe test key in .env: the payment step itself wasn't run)"}`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
