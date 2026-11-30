/** Shop settings. Everything a shopkeeper might change lives here. */
export const shop = {
  currency: "sek",
  /** Countries Stripe will accept a shipping address from (ISO codes). */
  shipToCountries: ["SE"] as const,
  /** Shipping is undecided: one flat option. Set amount to 0 for free shipping. Whole kronor. */
  shipping: { label: "Frakt inom Sverige", amount: 0 },
  /** Most of one piece in one size per order — every piece is made by hand. */
  maxQuantity: 5,
};

const kr = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 0 });
export const formatPrice = (amount: number) => `${kr.format(amount)} kr`;

/** "one size" in the data means no size choice. */
export const isOneSize = (sizes: string[]) => sizes.length === 0 || (sizes.length === 1 && sizes[0] === "one size");
export const sizeLabel = (size: string) => (size === "one size" ? "En storlek" : `Storlek ${size}`);
