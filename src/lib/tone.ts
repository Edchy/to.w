// The studio photos were taken in different light: one backdrop is a warm grey, the next a cold blue
// one, some darker. Side by side (the posters on Smycken) that shows. Here each main photo's backdrop is
// measured at build time and a colour matrix worked out that brings it to the backdrop they have on
// average: the same grey behind every piece, the files themselves untouched.
import { readdirSync } from "node:fs";
import sharp from "sharp";

const ROOT = "src/content/jewelry";
const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** The backdrop's colour: each channel's median (the piece is small, so the median is the backdrop). */
const backdrop = async (file: string) => {
  const { data } = await sharp(file).resize(48, 48, { fit: "fill" }).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  return [0, 1, 2].map((c) => {
    const values = Array.from({ length: data.length / 3 }, (_, i) => data[i * 3 + c]).sort((a, b) => a - b);
    return values[values.length >> 1];
  });
};

/** By slug: the values of an feColorMatrix that brings that piece's main photo to the shared backdrop. */
export async function getTones(slugs: string[]): Promise<Record<string, string>> {
  const folders = readdirSync(ROOT);
  const measured = await Promise.all(
    slugs.map(async (slug) => {
      const folder = folders.find((f) => plain(f) === plain(slug));
      const file = folder && readdirSync(`${ROOT}/${folder}`).find((f) => /^huvudbild\./i.test(f));
      return file ? await backdrop(`${ROOT}/${folder}/${file}`) : null;
    }),
  );
  const found = measured.filter((m) => m !== null);
  const target = [0, 1, 2].map((c) => found.reduce((sum, m) => sum + m[c], 0) / found.length);
  return Object.fromEntries(
    slugs.flatMap((slug, i) => {
      const m = measured[i];
      if (!m) return [];
      const [r, g, b] = m.map((v, c) => (target[c] / v).toFixed(3));
      return [[slug, `${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0`]];
    }),
  );
}
