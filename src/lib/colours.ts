/**
 * Each piece's colours, as on its poster (the front page's room and Smycken): a ground, the ink on it
 * (never black) and the shape's colour, the one with the most contrast against the ink (worked out in
 * ProductRoom). Pieces take them in order, the new ones first, so a piece has the same colours on its
 * poster and on its own page.
 */
const GROUNDS = ["--bg-lime", "--bg-pink", "--bg-ochre", "--bg-cobalt", "--bg-tomato"];
const INK: Record<string, string> = {
  "--bg-cobalt": "--bg-lime",
  "--bg-tomato": "--bg-lime",
  "--bg-lime": "--logo-blue",
  "--bg-pink": "--logo-blue",
  "--bg-ochre": "--bg-cobalt",
};
const FORM: Record<string, string> = {
  "--bg-cobalt": "--bg-tomato",
  "--bg-tomato": "--bg-cobalt",
  "--bg-lime": "--bg-pink",
  "--bg-pink": "--bg-lime",
  "--bg-ochre": "--bg-lime",
};
const SHAPES = ["circle", "arch", "blob"] as const;

/** The name a piece's title on its poster and on its page share, so one morphs into the other between pages. */
export const morphName = (slug: string) =>
  `piece-${slug.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

/** The pieces in poster order: the new ones first. */
export const inPosterOrder = <T extends { isNew: boolean }>(pieces: T[]) => [
  ...pieces.filter((p) => p.isNew),
  ...pieces.filter((p) => !p.isNew),
];

/** The colours (as CSS custom properties: --ground, --ink, --form) and shape of the piece at index i. */
export const pieceColours = (i: number) => {
  const ground = GROUNDS[i % GROUNDS.length];
  // On lime, a button's lime hover would vanish into the ground: it keeps a blue edge there.
  const mark = ground === "--bg-lime" ? "; --mark-border: var(--logo-blue)" : "";
  return {
    shape: SHAPES[i % SHAPES.length],
    style: `--ground: var(${ground}); --ink: var(${INK[ground]}); --form: var(${FORM[ground]})${mark}`,
  };
};

/**
 * A piece's own page in its poster's ground, with the site's checked pairs on it (as Samarbeten): the
 * ink for its text (at least 4.5:1), the name's colour (big text, at least 3:1) and the hover. On the
 * one dark ground (cobalt) the header turns light (theme). The poster's lime ink on tomato is too faint
 * for small text, so the page writes in black there.
 */
const PAGE: Record<string, { ink: string; title: string; hover: string; theme: "light" | "dark" }> = {
  "--bg-cobalt": { ink: "--bg-lime", title: "--bg-lime", hover: "--mono-0", theme: "dark" },
  "--bg-tomato": { ink: "--mono-6", title: "--mono-0", hover: "--bg-lime", theme: "light" },
  "--bg-ochre": { ink: "--mono-6", title: "--bg-cobalt", hover: "--bg-lime", theme: "light" },
  "--bg-lime": { ink: "--logo-blue", title: "--logo-blue", hover: "--bg-tomato", theme: "light" },
  "--bg-pink": { ink: "--mono-6", title: "--logo-blue", hover: "--bg-cobalt", theme: "light" },
};

/** The colours of the piece at poster index i, for its page (as CSS custom properties) and the header's theme. */
export const pageColours = (i: number) => {
  const ground = GROUNDS[i % GROUNDS.length];
  const c = PAGE[ground];
  const mark = ground === "--bg-lime" ? "; --mark-border: var(--logo-blue)" : "";
  return {
    theme: c.theme,
    style: `--ground: var(${ground}); --ink: var(${c.ink}); --title-ink: var(${c.title}); --mark-hover: var(${c.hover})${mark}`,
  };
};
