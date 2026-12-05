// Lighthouse on the built site (npm run build, npm run serve:dist, then npm run test:lighthouse):
// five pages on a phone and on a desktop. Prints the four scores and the main timings per page; the
// full reports land in output/lighthouse/ (not committed).
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";

const BASE = process.env.BASE ?? "http://127.0.0.1:4420";
const PAGES = ["/", "/smycken/", "/smycken/berg/", "/om/", "/workshop/"];
const OUT = "output/lighthouse";
mkdirSync(OUT, { recursive: true });

for (const form of ["mobile", "desktop"]) {
  for (const path of PAGES) {
    const file = `${OUT}/${form}${path.replaceAll("/", "_")}.json`;
    execFileSync(
      "npx",
      ["lighthouse", BASE + path, ...(form === "desktop" ? ["--preset=desktop"] : []), "--quiet", "--chrome-flags=--headless=new", "--output=json", `--output-path=${file}`],
      { stdio: "ignore" },
    );
    const { categories: c, audits: a } = JSON.parse(readFileSync(file, "utf8"));
    const scores = ["performance", "accessibility", "best-practices", "seo"].map((k) => Math.round(c[k].score * 100)).join(" / ");
    console.log(
      `${form.padEnd(8)}${path.padEnd(16)}${scores.padEnd(20)}LCP ${a["largest-contentful-paint"].displayValue}  TBT ${a["total-blocking-time"].displayValue}  CLS ${a["cumulative-layout-shift"].displayValue}  ${Math.round(a["total-byte-weight"].numericValue / 1024)} KB`,
    );
  }
}
console.log("\nScores: performance / accessibility / best practices / SEO");
