import type { ImageMetadata } from "astro";
import { getCollection, type CollectionEntry } from "astro:content";

export type Product = CollectionEntry<"jewelry">["data"] & { slug: string; images: ImageMetadata[] };

const toSlug = (entryId: string) => entryId.replace(/\/data$/, "").toLowerCase();

/**
 * A piece's photos are simply the image files in its folder (and its subfolders): add a file and it
 * shows, delete it and it's gone. Left out: cut-outs (a name with "cutout") and the folders
 * "explorations" and "originals". The main photo is the one named huvudbild (huvudbild.jpg,
 * huvudbild.avif…); without one, the first by name. The rest follow shuffled, so the grey studio
 * photos and the ones out in nature mix: random, but the same order for a piece every time (seeded by
 * its folder's name), so it doesn't change between builds.
 */
const files = import.meta.glob<ImageMetadata>("../content/jewelry/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}", {
  eager: true,
  import: "default",
});
const MAIN = /\/huvudbild\.[a-z]+$/i;

// A seeded shuffle (mulberry32 from a hash of the seed): random-looking, the same every time.
const shuffled = <T>(items: T[], seed: string) => {
  let h = 1779033703 ^ seed.length;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 3432918353), (h = (h << 13) | (h >>> 19));
  const random = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const photosIn = (folder: string) => {
  const [main, ...rest] = Object.entries(files)
    .filter(([path]) => path.startsWith(`../content/jewelry/${folder}/`))
    .filter(([path]) => !/cutout/i.test(path) && !/\/(explorations|originals)\//.test(path))
    .sort(([a], [b]) => Number(MAIN.test(b)) - Number(MAIN.test(a)) || a.localeCompare(b, "sv", { numeric: true }));
  return main ? [main, ...shuffled(rest, folder)].map(([, image]) => image) : [];
};

/** Every piece, newest first. The single source for pages and the checkout API. */
export async function getProducts(): Promise<Product[]> {
  const entries = await getCollection("jewelry");
  return entries
    .map((entry) => ({ ...entry.data, slug: toSlug(entry.id), images: photosIn(entry.filePath!.split("/").at(-2)!) }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const isPurchasable = (product: Product) => typeof product.price === "number" && product.price > 0 && !product.slutsald;
