import type { ImageMetadata } from "astro";
import { getCollection, type CollectionEntry } from "astro:content";

export type Product = CollectionEntry<"jewelry">["data"] & { slug: string; images: ImageMetadata[] };

const toSlug = (entryId: string) => entryId.replace(/\/data$/, "").toLowerCase();

/**
 * A piece's photos are simply the image files in its folder (and its subfolders): add a file and it
 * shows, delete it and it's gone. Left out: cut-outs (a name with "cutout") and the folders
 * "explorations" and "originals". The main photo is the one named huvudbild (huvudbild.jpg,
 * huvudbild.avif…); without one, the first by name. The rest follow by name.
 */
const files = import.meta.glob<ImageMetadata>("../content/jewelry/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}", {
  eager: true,
  import: "default",
});
const MAIN = /\/huvudbild\.[a-z]+$/i;
const photosIn = (folder: string) =>
  Object.entries(files)
    .filter(([path]) => path.startsWith(`../content/jewelry/${folder}/`))
    .filter(([path]) => !/cutout/i.test(path) && !/\/(explorations|originals)\//.test(path))
    .sort(([a], [b]) => Number(MAIN.test(b)) - Number(MAIN.test(a)) || a.localeCompare(b, "sv", { numeric: true }))
    .map(([, image]) => image);

/** Every piece, newest first. The single source for pages and the checkout API. */
export async function getProducts(): Promise<Product[]> {
  const entries = await getCollection("jewelry");
  return entries
    .map((entry) => ({ ...entry.data, slug: toSlug(entry.id), images: photosIn(entry.filePath!.split("/").at(-2)!) }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const isPurchasable = (product: Product) => typeof product.price === "number" && product.price > 0;
