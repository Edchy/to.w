/**
 * The pen for the hallmark in the hero's ring, after the words (RingMark's [data-stamp]): the inside
 * painted first (stroke by stroke), then each mark struck into it, one after another (it comes down
 * from large, fast, and is there). ?stampel=streck: no paint, just the marks. Returns a function that
 * takes it as far as p (0–1). Shared by the 3D ring (scripts/ring.ts, the scroll holds the pen) and
 * the still mark (it plays on its own).
 */
export function stampPen(stampEl: SVGSVGElement | null) {
  const filled = new URLSearchParams(location.search).get("stampel") !== "streck";
  if (stampEl) stampEl.dataset.variant = filled ? "fylld" : "streck";
  const strokes = stampEl && filled
    ? [...stampEl.querySelectorAll<SVGPathElement>(".hero__paint")].map((path) => {
        const len = path.getTotalLength();
        path.style.strokeDasharray = `${len} ${len + 1}`;
        path.style.strokeDashoffset = String(len);
        return { path, len };
      })
    : [];
  const marks = stampEl ? [...stampEl.querySelectorAll<SVGGElement>("[data-strike]")] : [];
  // The paint takes the first part of the pen's way; the marks share the rest.
  const PAINT = strokes.length ? 0.6 : 0;
  const total = strokes.reduce((t, s) => t + s.len, 0);
  return (p: number) => {
    let at = Math.min(1, p / (PAINT || 1)) * total;
    for (const s of strokes) {
      const local = Math.min(1, Math.max(0, at / s.len));
      s.path.style.strokeDashoffset = String(s.len * (1 - local));
      s.path.style.visibility = local > 0 ? "visible" : "hidden";
      at -= s.len;
    }
    marks.forEach((mark, i) => {
      const local = Math.min(1, Math.max(0, ((p - PAINT) / (1 - PAINT)) * marks.length - i));
      // Coming down faster and faster, from well over its size.
      mark.style.opacity = String(Math.min(1, local * 3));
      mark.style.scale = String(1 + 0.8 * (1 - local * local * local));
    });
  };
}
