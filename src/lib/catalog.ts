import { getCollection, type CollectionEntry } from "astro:content";

export type Product = CollectionEntry<"jewelry">["data"] & { slug: string };

const toSlug = (entryId: string) => entryId.replace(/\/data$/, "").toLowerCase();

/** Every piece, newest first. The single source for pages and the checkout API. */
export async function getProducts(): Promise<Product[]> {
  const entries = await getCollection("jewelry");
  return entries
    .map((entry) => ({ ...entry.data, slug: toSlug(entry.id) }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const isPurchasable = (product: Product) => typeof product.price === "number" && product.price > 0;
