# Gotchas

_Log mistakes and hard-won lessons here so they don't repeat._

- `THREE.MathUtils.smoothstep(x, min, max)` returns 0 for `x <= min` before checking `max`, so reversed edges (GLSL-style fade-out) give 0 everywhere. Write fade-outs as `1 - smoothstep(x, a, b)` with `a < b`.
- A second ScrollTrigger on an element another trigger pins (`pin: true`) never updated here. Drive secondary tweens from the pinning trigger's `onUpdate` (a paused timeline + `.progress()`).
- An inline span's bounding box is the font's content area, not the glyph ink. To place something on a letter, measure with canvas `measureText` (`actualBoundingBox*`, `fontBoundingBoxAscent`).
- At heading sizes, a `.t-hand` phrase (scaled ×√φ, line-height 0) that wraps onto its own line collides with the line above. Keep hand phrases in headings short or on their own line (`.t-hand-block`).
