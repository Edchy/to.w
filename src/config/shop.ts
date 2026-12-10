/** Shop settings. Everything a shopkeeper might change lives here. */
export const shop = {
  currency: "sek",
  /** Countries Stripe will accept a shipping address from (ISO codes). */
  shipToCountries: ["SE"] as const,
  /** One flat, tracked option. Set amount to 0 for free shipping. Whole kronor. */
  shipping: { label: "Spårbar frakt inom Sverige", amount: 56 },
  /** Fetching it from her instead, free: the second delivery choice on Stripe's page. */
  pickup: { label: "Hämta i Järna (jag mejlar när smycket är klart)" },
  /** Most of one piece in one size per order — every piece is made by hand. */
  maxQuantity: 5,
};

const kr = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 0 });
export const formatPrice = (amount: number) => `${kr.format(amount)} kr`;

/** "one size" in the data means no size choice. */
export const isOneSize = (sizes: string[]) => sizes.length === 0 || (sizes.length === 1 && sizes[0] === "one size");
/** A size as written in Swedish: "16.5" in the data reads "16,5". */
export const sizeName = (size: string) => size.replace(".", ",");
export const sizeLabel = (size: string) => (size === "one size" ? "En storlek" : `Storlek ${sizeName(size)}`);
