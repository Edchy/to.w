// Serves tw-revamp's dist/ like Netlify would, for local audits: static files, and /.netlify/images
// resized and converted by sharp (as Netlify's image CDN does: webp/avif by Accept, w/h/fit).
// Usage: npm run serve:dist (after npm run build), or node scripts/serve-dist.mjs [dist dir] [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, extname, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const [root = "dist", port = "4420"] = process.argv.slice(2);
const sharp = createRequire(import.meta.url)("sharp");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".json": "application/json", ".mp4": "video/mp4", ".ico": "image/x-icon" };
const cache = new Map();

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  try {
    if (url.pathname === "/.netlify/images") {
      const key = url.search + (req.headers.accept?.includes("avif") ? "a" : "");
      if (!cache.has(key)) {
        const src = await readFile(join(root, normalize("/" + url.searchParams.get("url"))));
        const w = Number(url.searchParams.get("w")) || undefined;
        const h = Number(url.searchParams.get("h")) || undefined;
        const fm = url.searchParams.get("fm") || (req.headers.accept?.includes("avif") ? "avif" : "webp");
        const out = await sharp(src).resize(w, h, { fit: url.searchParams.get("fit") || "cover", withoutEnlargement: true }).toFormat(fm, { quality: Number(url.searchParams.get("q")) || 75 }).toBuffer();
        cache.set(key, [out, `image/${fm}`]);
      }
      const [body, type] = cache.get(key);
      res.writeHead(200, { "content-type": type, "cache-control": "public, max-age=31536000, immutable" });
      return res.end(body);
    }
    let path = join(root, normalize(decodeURIComponent(url.pathname)));
    if ((await stat(path).catch(() => null))?.isDirectory()) path = join(path, "index.html");
    const body = await readFile(path);
    const type = types[extname(path)] || "application/octet-stream";
    const zip = /text|javascript|json|svg/.test(type) && req.headers["accept-encoding"]?.includes("gzip");
    res.writeHead(200, { "content-type": type, ...(zip ? { "content-encoding": "gzip" } : {}), "cache-control": path.includes("/_astro/") ? "public, max-age=31536000, immutable" : "no-cache" });
    res.end(zip ? gzipSync(body) : body);
  } catch {
    const page = await readFile(join(root, "404.html")).catch(() => "Not found");
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
    res.end(page);
  }
}).listen(Number(port), "127.0.0.1", () => console.log(`ready on ${port}`));
