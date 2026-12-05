/** Handwriting as pen strokes: shared by the scribble and the page where you write it yourself. */
export type Pt = [number, number];
export type Strokes = Pt[][];

/** Where a hand written on /penna/ is kept in this browser until it is made permanent, per word. */
export const handKey = (word: string) => (word === "silversmycken" ? "tow:hand" : `tow:hand:${word}`);

/** Every line of a hand is scaled to this height (in viewBox units), so one stroke width suits them all. */
export const HAND_HEIGHT = 36;

/** How many lines each hand is written in (on /penna/ and in the plotter's stand-in); one if not listed. */
export const HAND_LINES: Record<string, number> = { hero: 2 };

// Catmull–Rom through the points, as cubic Béziers: the hand never draws a dead-straight segment.
export function smooth(pts: Pt[]) {
  const f = (v: number) => v.toFixed(2);
  if (pts.length === 1) return `M${f(pts[0][0])},${f(pts[0][1])} l0.01,0`;
  if (pts.length < 3) return `M${pts.map((p) => p.map(f).join(",")).join(" L")}`;
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const [p1, p2] = [pts[i], pts[i + 1]];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1.map(f).join(",")} ${c2.map(f).join(",")} ${f(p2[0])},${f(p2[1])}`;
  }
  return d;
}

export function viewBox(strokes: Strokes, pad = 2) {
  const all = strokes.flat();
  const minX = Math.min(...all.map((p) => p[0])) - pad;
  const minY = Math.min(...all.map((p) => p[1])) - pad;
  const w = Math.max(...all.map((p) => p[0])) - minX + pad;
  const h = Math.max(...all.map((p) => p[1])) - minY + pad;
  return `${minX} ${minY} ${w} ${h}`;
}

/** Scale and move a hand so it starts at 0,0 and stands HAND_HEIGHT tall for each of its lines. */
export function normalise(strokes: Strokes, lines = 1): Strokes {
  const all = strokes.flat();
  const minX = Math.min(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1]));
  const h = Math.max(...all.map((p) => p[1])) - minY || 1;
  const k = (HAND_HEIGHT * lines) / h;
  return strokes.map((s) => s.map(([x, y]) => [+((x - minX) * k).toFixed(2), +((y - minY) * k).toFixed(2)] as Pt));
}
