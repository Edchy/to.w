// Smoke test of the built site (npm run build, npm run serve:dist, then npm run test:smoke).
// From the front page it follows every internal link, on a phone (390) and a desktop (1280), and
// reports: pages that don't answer 200, console errors and page errors, failed requests, broken
// images, sideways scroll. Then each page again with reduced motion, and without JavaScript (is there
// still something to read?). Exits 1 if anything failed.
import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://127.0.0.1:4420";
const SKIP = [/^\/penna\//, /^\/system\//, /^\/\.netlify\//]; // tools, not pages of the site; image links
// Pages nothing links to: Stripe sends the visitor there.
const START = ["/", "/kassa/tack/", "/kassa/avbruten/"];
const problems = [];
const note = (where, what) => problems.push(`${where}  ${what}`);

const browser = await chromium.launch();

async function visit(context, path, label) {
  const page = await context.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("requestfailed", (r) => !r.url().includes("/api/") && errors.push(`failed: ${r.url()}`));
  page.on("response", (r) => r.status() >= 400 && r.url().startsWith(BASE) && errors.push(`${r.status()}: ${r.url().slice(BASE.length)}`));
  const res = await page.goto(BASE + path, { waitUntil: "networkidle" });
  if (res?.status() !== 200) note(`${label} ${path}`, `status ${res?.status()}`);
  // Down the page and back, so lazy images and scroll scenes load.
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(800);
  const facts = await page.evaluate(() => ({
    sideways: document.documentElement.scrollWidth - innerWidth,
    broken: [...document.images].filter((i) => i.complete && i.currentSrc && i.naturalWidth === 0).map((i) => i.currentSrc.slice(0, 80)),
    links: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
  }));
  for (const e of new Set(errors)) note(`${label} ${path}`, e.slice(0, 160));
  if (facts.sideways > 0) note(`${label} ${path}`, `scrolls sideways by ${facts.sideways}px`);
  for (const b of facts.broken) note(`${label} ${path}`, `broken image ${b}`);
  await page.close();
  return facts.links;
}

const sizes = [
  { label: "phone", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { label: "desktop", viewport: { width: 1280, height: 800 } },
];
const seen = new Set();
for (const { label, ...options } of sizes) {
  const context = await browser.newContext(options);
  const queue = [...START];
  const done = new Set();
  while (queue.length) {
    const path = queue.shift();
    if (done.has(path)) continue;
    done.add(path);
    seen.add(path);
    const links = await visit(context, path, label);
    for (const href of links) {
      if (!href || href.startsWith("#") || /^(mailto|tel):/.test(href)) continue;
      const url = new URL(href, BASE + path);
      if (url.origin !== BASE) continue;
      if (!SKIP.some((s) => s.test(url.pathname)) && !done.has(url.pathname)) queue.push(url.pathname);
    }
  }
  await context.close();
}

// Reduced motion, and no JavaScript: each page still shows its words.
for (const [label, options] of [
  ["reduced-motion", { reducedMotion: "reduce", viewport: { width: 390, height: 844 } }],
  ["no-js", { javaScriptEnabled: false, viewport: { width: 390, height: 844 } }],
]) {
  const context = await browser.newContext(options);
  for (const path of seen) {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(BASE + path, { waitUntil: "load" });
    await page.waitForTimeout(600);
    // Something in the main area that is actually visible (not hidden behind a curtain at opacity 0).
    const visible = await page.evaluate(() => {
      const main = document.querySelector("main") ?? document.body;
      return [...main.querySelectorAll("h1, h2, p, img")].some((el) => {
        const r = el.getBoundingClientRect();
        let node = el;
        while (node) {
          const s = getComputedStyle(node);
          if (s.opacity === "0" || s.visibility === "hidden" || s.display === "none") return false;
          node = node.parentElement;
        }
        return r.width > 0 && r.height > 0 && r.top < innerHeight;
      });
    });
    if (!visible) note(`${label} ${path}`, "nothing visible in the first screen");
    for (const e of errors) note(`${label} ${path}`, e.slice(0, 160));
    await page.close();
  }
  await context.close();
}

// A page of the site's own for a missing address (Netlify serves dist/404.html).
{
  const context = await browser.newContext();
  const page = await context.newPage();
  const res = await page.goto(`${BASE}/404.html`);
  if (res?.status() !== 200) note("404", "no 404 page of the site's own (dist/404.html)");
  await context.close();
}

await browser.close();
console.log(`${seen.size} pages: ${[...seen].join(" ")}`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n` + problems.map((p) => `  ${p}`).join("\n"));
  process.exit(1);
}
console.log("No problems.");
