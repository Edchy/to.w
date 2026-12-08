import { getImage } from "astro:assets";
import { getProducts } from "../lib/catalog";
import { formatPrice } from "../config/shop";

export type LabProduct = {
  slug: string;
  title: string;
  kind: string;
  price: string;
  /** The price in kronor; undefined while it is not set. */
  priceAmount?: number;
  /** Optimised image, used both as <img> fallback and as WebGL texture. */
  src: string;
  width: number;
  height: number;
  /** Every image of the piece (same size), for galleries. */
  gallery: string[];
  /** Every image with its size; srcset offers it at half the width too, for small screens. */
  photos: { src: string; srcset: string; width: number; height: number }[];
  description: string;
  body: string;
  material: string;
  technique: string;
  design: string;
  sizes: string[];
  /** A chain that can be bought with it (a pendant), from the data. */
  chain?: { price: number; label: string };
  year: string;
  /** Flagged as new ("nytt" in the data): shown under Nyheter. */
  isNew: boolean;
  /** Sold out ("slutsald" in the data): "Slutsåld" where the price is, a waitlist on its page. */
  soldOut: boolean;
};

const clean = (value?: string) => (value && value.trim() !== "tba" ? value.trim() : "");

/** Products with their first photo prepared for the lab, newest first. */
export async function getLabProducts(width = 1200): Promise<LabProduct[]> {
  const products = await getProducts();
  return Promise.all(
    products
      .filter((p) => p.images.length > 0)
      .map(async (p) => {
        const [first, ...rest] = await Promise.all(p.images.map((src) => getImage({ src, width, widths: [Math.round(width / 2), width], format: "webp" })));
        return {
          slug: p.slug,
          title: p.title,
          kind: p.kind ?? "",
          price: p.slutsald ? "Slutsåld" : p.price ? formatPrice(p.price) : "Pris kommer",
          priceAmount: p.price || undefined,
          src: first.src,
          width: Number(first.attributes.width),
          height: Number(first.attributes.height),
          gallery: [first.src, ...rest.map((r) => r.src)],
          photos: [first, ...rest].map((r) => ({
            src: r.src,
            srcset: r.srcSet.attribute,
            width: Number(r.attributes.width),
            height: Number(r.attributes.height),
          })),
          description: clean(p.description),
          body: clean(p.body),
          material: clean(p.material),
          technique: clean(p.technique),
          design: clean(p.design),
          sizes: p.sizes,
          chain: p.chain,
          soldOut: Boolean(p.slutsald),
          year: p.date.slice(0, 4),
          isNew: Boolean(p.nytt),
        };
      }),
  );
}
