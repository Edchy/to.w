/**
 * The pen for the hallmark in the hero's ring, after the words (RingMark's [data-stamp]): the inside
 * painted first (stroke by stroke), then the marks struck into it in beats (each comes down from large,
 * fast, and is there). A mark's data-strike is its beat; one with data-slide is struck that far (in the
 * drawing's units) to the side, rests there a beat, and slides home over the one after: her mark is struck whole, O·, and
 * its dot then moves out to be the other eye. ?stampel=streck: no paint, just the marks. Returns a function that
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
  const marks = (stampEl ? [...stampEl.querySelectorAll<SVGGElement>("[data-strike]")] : []).map((el) => ({
    el,
    beat: Number(el.dataset.strike),
    slide: Number(el.dataset.slide ?? 0),
  }));
  const beats = Math.max(0, ...marks.map((m) => m.beat + (m.slide ? 3 : 1)));
  // The paint takes the first part of the pen's way; the beats share the rest.
  const PAINT = strokes.length ? 0.35 : 0;
  const total = strokes.reduce((t, s) => t + s.len, 0);
  return (p: number) => {
    let at = Math.min(1, p / (PAINT || 1)) * total;
    for (const s of strokes) {
      const local = Math.min(1, Math.max(0, at / s.len));
      s.path.style.strokeDashoffset = String(s.len * (1 - local));
      s.path.style.visibility = local > 0 ? "visible" : "hidden";
      at -= s.len;
    }
    const beat = (b: number) => Math.min(1, Math.max(0, ((p - PAINT) / (1 - PAINT)) * beats - b));
    for (const mark of marks) {
      const local = beat(mark.beat);
      // Coming down faster and faster, from well over its size.
      mark.el.style.opacity = String(Math.min(1, local * 3));
      mark.el.style.scale = String(1 + 0.8 * (1 - local * local * local));
      if (mark.slide) {
        const home = beat(mark.beat + 2);
        mark.el.style.translate = `${(mark.slide * (1 - home * home * (3 - 2 * home))).toFixed(4)}px 0`;
      }
    }
  };
}
