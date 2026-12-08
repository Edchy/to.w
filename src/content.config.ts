import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

const productSchema = () =>
  z.object({
    title: z.string(),
    /** What the piece is ("ring", "hänge"), used in the page title for search results. */
    kind: z.string(),
    /** Leave out while the price is not set; pages then say "pris kommer". */
    price: z.number().optional(),
    sizes: z.array(z.string()),
    /** A chain that can be bought with it (a pendant): its price in kronor and how it is named, e.g.
     *  { "price": 200, "label": "kedja 45 cm" }. Left out where there is none. */
    chain: z.object({ price: z.number(), label: z.string() }).optional(),
    description: z.string(),
    material: z.string(),
    technique: z.string(),
    design: z.string(),
    // The photos are the image files in the piece's folder (see lib/catalog.ts), not listed here.
    date: z.string(),
    body: z.string(),
    /** Shown in the "Nytt" section. */
    nytt: z.boolean(),
    /** Sold out: can't be bought; its page offers a waitlist instead (api/vantelista). */
    slutsald: z.boolean(),
  });

const jewelry = defineCollection({
  loader: glob({ pattern: "**/data.json", base: "./src/content/jewelry" }),
  schema: productSchema,
});

export const collections = { jewelry };
