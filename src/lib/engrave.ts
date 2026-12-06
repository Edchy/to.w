import * as THREE from "three";

/**
 * The ring's inscription, engraved again at twice the model's texture resolution.
 *
 * The model came with the poem baked into its maps at about 15 texture pixels of letter height, with
 * the surface scratches running through it: blocky up close, and lit by the glow every broken edge
 * showed. Here the old letters are covered with the ring's own hammered surface from just above them,
 * and the poem is set again in Instrument Serif italic (the hallmark in Geist Mono). The new letters
 * live only in the occlusion map's blue channel (unused: the metal needs no metalness map), as a soft
 * mask the shader turns into a groove, a matte floor and a glow, so it can bring them in over time.
 */

const SCALE = 2; // the new maps are twice the model's (2048 × 256)
// Where the baked letters sit, in the model's rows (descenders and accents included), and the rows of
// plain surface copied over them.
const BAND = [100, 158];
const FROM = 38;
// The new text, in the model's units: where the poem starts, and the baseline. The hallmark goes in
// the middle of the plain stretch the poem leaves, well apart from it.
const POEM_X = 740;
const BASELINE = 143;

// The poem (Karin Boye's; she is named in the lines spoken while the ring is held, scripts/ring.ts).
export const POEM = "Nog finns det mål och mening i vår färd – men det är vägen, som är mödan värd.";
const HALLMARK = "S925 O·";

/** The two maps, rebuilt: [normal, occlusion–roughness (+ the inscription's mask in blue)]. */
export function engrave(normal: THREE.Texture, orm: THREE.Texture): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const src = normal.image as CanvasImageSource & { width: number; height: number };
  const W = src.width * SCALE;
  const H = src.height * SCALE;
  const band = BAND.map((y) => y * SCALE);
  const bandH = band[1] - band[0];

  // Each map scaled up, its letter band covered by the surface above it.
  const clean = (texture: THREE.Texture) => {
    const c = Object.assign(document.createElement("canvas"), { width: W, height: H });
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.imageSmoothingQuality = "high";
    g.drawImage(texture.image as CanvasImageSource, 0, 0, W, H);
    g.drawImage(c, 0, FROM * SCALE, W, bandH, 0, band[0], W, bandH);
    return { c, g };
  };
  const n = clean(normal);
  const o = clean(orm);

  // The inscription, white on black, softened so it reads as a cut with sloped walls.
  const text = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const t = text.getContext("2d")!;
  t.fillStyle = "#000";
  t.fillRect(0, 0, W, H);
  t.fillStyle = "#fff";
  t.textBaseline = "alphabetic";
  const y = BASELINE * SCALE;
  t.font = `italic 400 ${44 * SCALE}px "Instrument Serif", serif`;
  const poemW = t.measureText(POEM).width;
  // The poem runs once round the band; whatever passes the seam comes back in at the start.
  for (const x of [POEM_X * SCALE, POEM_X * SCALE - W]) t.fillText(POEM, x, y);
  t.font = `600 ${28 * SCALE}px "Geist Mono Variable", monospace`;
  const markW = t.measureText(HALLMARK).width;
  const markX = (POEM_X * SCALE + poemW + (W - poemW - markW) / 2) % W;
  for (const x of [markX, markX - W]) t.fillText(HALLMARK, x, y);
  const soft = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const s = soft.getContext("2d", { willReadFrequently: true })!;
  // Soft enough for sloped walls, not so soft that thin strokes (the ring on the å) fade out.
  s.filter = `blur(${SCALE * 0.75}px)`;
  s.drawImage(text, 0, 0);
  const mask = s.getImageData(0, 0, W, H).data;

  const px = o.g.getImageData(0, 0, W, H);
  for (let i = 0; i < mask.length; i += 4) px.data[i + 2] = mask[i];
  o.g.putImageData(px, 0, 0);

  return [n.c, o.c].map((c, i) => {
    const from = i === 0 ? normal : orm;
    const tex = new THREE.CanvasTexture(c);
    tex.flipY = from.flipY;
    tex.wrapS = from.wrapS;
    tex.wrapT = from.wrapT;
    tex.colorSpace = from.colorSpace;
    tex.channel = from.channel;
    return tex;
  }) as [THREE.CanvasTexture, THREE.CanvasTexture];
}

/** Texel size of the rebuilt maps, for the shader's groove (it reads the mask a texel either side). */
export const texel = (tex: THREE.Texture) => {
  const c = tex.image as HTMLCanvasElement;
  return new THREE.Vector2(1 / c.width, 1 / c.height);
};
