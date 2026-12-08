// The front page's 3D ring (components/RingMark.astro): everything that needs three.js. The component
// fetches this only where the ring runs (WebGL, motion allowed, not a phone), so a phone never
// downloads the 3D library.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { gsap, ScrollTrigger, pointer, lenis } from "../lib/motion";
import { tokenColor } from "../lib/gl";
import { engrave, texel } from "../lib/engrave";
import { stampPen } from "../lib/stamp";
import { heroSeen, markHeroSeen, RESTAMP } from "../lib/heroSeen";
// Imported for its URL: the build gives it a hashed name, so a browser keeps it for good and fetches it
// again only when the model changes. Its textures are WebP (EXT_texture_webp), a third of the JPEGs.
import ringModel from "../assets/models/band-ring-mono.glb?url";

const canvas = document.querySelector<HTMLCanvasElement>("[data-ring-canvas]")!;
const hero = document.querySelector<HTMLElement>("[data-hero]")!;
const sequence = hero.dataset.sequence as "push" | "gather" | "reduce";
const word = document.querySelector<HTMLElement>("[data-word]")!;
const tEl = document.querySelector<HTMLElement>("[data-t]")!;
const oSlot = document.querySelector<HTMLElement>("[data-o]")!;
const dotEl = document.querySelector<HTMLElement>("[data-dot]")!;
const wEl = document.querySelector<HTMLElement>("[data-w]")!;
const backdrop = document.querySelector<HTMLElement>("[data-backdrop]")!;
const credit = document.querySelector<HTMLElement>("[data-credit]")!;
const creditLine = credit.querySelector<HTMLElement>("[data-credit-line]")!;
const curtain = document.querySelector<HTMLElement>("[data-curtain]")!;
const lift = () => curtain.classList.add("is-up");

// In the hand, seconds after it is up: the lines, one at a time; the letters come up slowly from
// REVEAL_AT over REVEAL_FOR.
// Two voices: the one who knows the ring ("a", the small capitals) and the one holding it ("b", the
// serif in italics).
const LINES: [number, string, "a" | "b"][] = [
  [0.4, "Hold out your hand. It's quite cool.", "a"],
  [2.6, "What can you see? Can you see anything?", "a"],
  [4.8, "Nothing. There's nothing.", "b"],
  [6.6, "Wait… There are markings.", "b"],
  [8.6, "It's some form of Swedish. I can't read it.", "b"],
  [11, "There are few who can.", "a"],
  [13.2, "The language is that of Karin Boye, which I will absolutely utter here.", "a"],
  [16.8, "In the common tongue it says…", "a"],
  [18.8, "Nothing worth making is made in a hurry.", "a"],
  [21.6, "So stay a while. The making is the good part.", "a"],
];
const REVEAL_AT = 5;
const REVEAL_FOR = 6;
const smooth01 = (v: number) => {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
};
// The last line stays this long, then fades away and leaves the ring to itself.
const LAST_FOR = 3.5;
let heldAt: number | null = null;
let pausedAt: number | null = null;
let spoken = -1;
const speak = (since: number, up: boolean) => {
  let i = -1;
  if (up && since < LINES[LINES.length - 1][0] + LAST_FOR)
    for (let k = 0; k < LINES.length; k++) if (since >= LINES[k][0]) i = k;
  if (i === spoken) return;
  spoken = i;
  if (i >= 0) {
    creditLine.textContent = LINES[i][1];
    creditLine.dataset.voice = LINES[i][2];
    creditLine.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 377, easing: "ease-out" });
  } else if (creditLine.textContent) {
    creditLine.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 987, easing: "ease-in-out", fill: "forwards" }).finished.then(
      (a) => {
        if (spoken < 0) creditLine.textContent = "";
        a.cancel();
      },
    );
  }
};
const intro = hero.dataset.intro !== undefined;
// With the intro, the first part of the pinned scroll belongs to setting the ring down.
const INTRO = 0.35;
// With a scribble (push and gather), the last part of the pinned scroll writes it.
// The words under the mark.
const scribbleEl = hero.querySelector<SVGSVGElement>(".hero__scribble");
// The hallmark in the ring, after the words (lib/stamp.ts).
const stampEl = hero.querySelector<SVGSVGElement>("[data-stamp]");
const drawStamp = stampPen(stampEl);
// Pinned scroll, in % of the screen: the sequence (longer with the intro), then a short stretch to write.
const PIN = intro ? 180 : 120;
const PEN = scribbleEl && sequence !== "reduce" ? (stampEl ? 116 : 60) : 0;
const WRITE = PEN / (PIN + PEN);

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.z = 10;
const viewHeight = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

// outer: position, scale, tilt — spin: rotation about the ring's own axis
const outer = new THREE.Group();
const spin = new THREE.Group();
outer.add(spin);
scene.add(outer);

const resize = () => {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
};
resize();
addEventListener("resize", resize);

// Screen px → world units on the z = 0 plane.
const toWorld = (x: number, y: number) => {
  const u = viewHeight / innerHeight;
  return new THREE.Vector3((x - innerWidth / 2) * u, -(y - innerHeight / 2) * u, 0);
};

let material: THREE.MeshPhysicalMaterial | null = null;
// The metal's colour at rest and in the hand. Ink: the ink token, so the ring sits with the dot.
const silver = new THREE.Color(0xffffff);
const tone = hero.dataset.tone;
const inkColor = tokenColor("--mono-6").convertSRGBToLinear();
// Blue: the logo blue, metal and letters alike.
const blueColor = tokenColor("--logo-blue").convertSRGBToLinear();
const rest = tone === "ink" ? inkColor.clone() : tone === "blue" ? blueColor.clone() : silver.clone();
// In the hand: a blue ring stays blue; the others turn silver.
const heldColor = tone === "blue" ? blueColor : silver;
// The inscription: hidden at first in the hand, then it comes up like the One Ring's letters in the
// fire (reveal 0 → 1), flaring as it appears and settling to a faint glow.
const glowColor = tokenColor("--bg-ochre").convertSRGBToLinear();
const glow = { value: new THREE.Color(0, 0, 0) };
const reveal = { value: 0 };
const step = { value: new THREE.Vector2(1, 1) };
const sharp = renderer.capabilities.getMaxAnisotropy();
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// The inscription is drawn in the page's faces, so they must be in before the ring is built.
const engraveFaces = Promise.all([
  document.fonts.load(`italic 88px "Instrument Serif"`),
  document.fonts.load(`600 56px "Geist Mono Variable"`),
]);
loader.load(ringModel, async (gltf) => {
  await engraveFaces;
  const ring = gltf.scene;
  ring.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const source = child.material as THREE.MeshStandardMaterial;
      // The surface without the model's own blurry letters, and the poem set again, sharp (engrave.ts).
      const [normalMap, orm] = engrave(source.normalMap!, source.aoMap!);
      step.value = texel(orm);
      // Crisp at a slant: the poem stays sharp as the band turns away from you.
      for (const map of [normalMap, orm]) map.anisotropy = sharp;
      child.material = material = new THREE.MeshPhysicalMaterial({
        color: rest.clone(),
        metalness: 1,
        roughness: 0.3,
        normalMap,
        normalScale: new THREE.Vector2(1, 1),
        roughnessMap: orm,
        aoMap: orm,
        clearcoat: 0.4,
        clearcoatRoughness: 0.1,
      });
      // The inscription is the mask in the occlusion map's blue channel. As it is revealed it is cut
      // in (the normal tips along the mask's slope), its floor goes matte and shadowed, and it glows.
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { uGlow: glow, uReveal: reveal, uStep: step });
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform vec3 uGlow;\nuniform float uReveal;\nuniform vec2 uStep;")
          .replace(
            "mapN.xy *= normalScale;",
            `mapN.xy *= normalScale;
            {
              vec2 d = uStep * 2.0;
              float mL = texture2D(aoMap, vNormalMapUv - vec2(d.x, 0.0)).b;
              float mR = texture2D(aoMap, vNormalMapUv + vec2(d.x, 0.0)).b;
              float mD = texture2D(aoMap, vNormalMapUv - vec2(0.0, d.y)).b;
              float mU = texture2D(aoMap, vNormalMapUv + vec2(0.0, d.y)).b;
              // The walls of the cut catch the light (the slope of the mask), the floor is flat.
              mapN.xy += vec2(mR - mL, mU - mD) * 1.3 * uReveal;
            }`,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            "#include <roughnessmap_fragment>\nfloat engraved = texture2D(aoMap, vAoMapUv).b * uReveal;\nroughnessFactor = mix(roughnessFactor, 0.5, engraved);",
          )
          .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectSpecular *= 1.0 - 0.3 * engraved;")
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlow * smoothstep(0.2, 0.75, texture2D(aoMap, vAoMapUv).b);");
      };
    }
  });
  // Normalise to diameter 1, centred.
  const box = new THREE.Box3().setFromObject(ring);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  ring.position.sub(centre);
  const holder = new THREE.Group();
  holder.add(ring);
  holder.scale.setScalar(1 / Math.max(size.x, size.z));
  spin.add(holder);

  oSlot.classList.add("is-ring");
  start();
}, undefined, () => {
  // No ring after all: the O is a letter again.
  hero.classList.add("is-static");
  lift();
});

// Ink boxes (not line boxes) from canvas text metrics in the same font. The O: its centre as an
// offset from the span's top-left, and its size. The dot: where its centre sits relative to the O's
// centre in the finished mark, and its own centre within its span (the origin it scales around).
const ink = { dx: 0, dy: 0, size: 0, slot: 0, dotX: 0, dotY: 0, dotR: 0, dotDx: 0, dotDy: 0 };
const measure = () => {
  oSlot.style.marginInlineEnd = "0px";
  oSlot.style.paddingInline = "0px";
  for (const el of [tEl, dotEl, wEl, word]) el.style.transform = el.style.translate = "";
  const cs = getComputedStyle(oSlot);
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = ctx.measureText("O");
  // The ring is a circle as tall as the O, so it stands as high as the T and W. Instrument Serif's
  // O is a narrow oval, so its slot opens on both sides by the difference.
  const high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const wide = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
  const pad = Math.max(0, high - wide) / 2;
  oSlot.style.paddingInline = `${pad}px`;
  ink.slot = oSlot.getBoundingClientRect().width;
  ink.dx = pad + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
  // An inline box is the font's content area: the baseline sits fontBoundingBoxAscent below its top.
  ink.dy = m.fontBoundingBoxAscent - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  ink.size = high;

  const d = ctx.measureText("·");
  ink.dotDx = (d.actualBoundingBoxRight - d.actualBoundingBoxLeft) / 2;
  ink.dotDy = d.fontBoundingBoxAscent - (d.actualBoundingBoxAscent - d.actualBoundingBoxDescent) / 2;
  ink.dotR = (d.actualBoundingBoxRight + d.actualBoundingBoxLeft) / 2;
  const o = oSlot.getBoundingClientRect();
  const dot = dotEl.getBoundingClientRect();
  ink.dotX = dot.left + ink.dotDx - (o.left + ink.dx);
  ink.dotY = dot.top + ink.dotDy - (o.top + ink.dy);
  dotEl.style.transformOrigin = `${ink.dotDx}px ${ink.dotDy}px`;
};
// Measured once the wordmark's face (Instrument Serif) has loaded.
let measured = false;
document.fonts.load(`400 100px "Instrument Serif"`).then(() => {
  measure();
  measured = true;
});
addEventListener("resize", measure);

function start() {
  const state = { p: 0 };
  // The sequence plays once per visit: the first time it is scrolled past, it stays finished. The
  // pin and its scroll go, and the page is moved up by as much in the same moment (no jump), so
  // scrolling back up finds the mark done instead of playing it all again.
  let done = false;
  const finish = (self: ScrollTrigger) => {
    if (done) return;
    done = true;
    state.p = 1;
    const gone = self.end - self.start;
    const y = scrollY - gone;
    self.kill();
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo(0, y);
    ScrollTrigger.refresh();
    markHeroSeen();
  };
  // Seen before in this tab: no pin, the mark stands finished and the hallmark is struck again.
  if (heroSeen) {
    done = true;
    state.p = 1;
    const strike = { p: 0 };
    drawStamp(0);
    gsap.to(strike, { p: 1, duration: RESTAMP, delay: 0.377, ease: "none", onUpdate: () => drawStamp(strike.p) });
  } else ScrollTrigger.create({
    trigger: hero,
    start: "top top",
    // The intro sets the ring down first; the scribble is written after it sits.
    end: `+=${PIN + PEN}%`,
    pin: true,
    scrub: 1,
    onUpdate: (self) => {
      if (!done) state.p = self.progress;
    },
    onLeave: finish,
  });

  // Pick the ring up: press on it and it lifts towards you, tilted so you look inside it. Drag
  // sideways to turn it (the poem passes by), up and down to tilt it, wheel while pressing to bring
  // it closer. Let go and it goes back; picked up again within GRACE seconds, the lines and letters
  // carry on where they were, after that they start over.
  const hold = { lift: 0, tilt: 0, zoom: 1 };
  let velocity = 0;
  let held = false; // the button is down on it
  let up = false; // it is in the hand
  // Let go and it waits in the air this long: catch it again and you are where you were.
  const GRACE = 2;
  let last = { x: 0, y: 0 };

  // Where the ring is on screen, as a circle (the hole counts: it is easier to grab).
  const screen = { x: 0, y: 0, r: 0 };
  const onRing = (x: number, y: number) => Math.hypot(x - screen.x, y - screen.y) < screen.r * 1.1;

  const putDown = () => {
    if (!up) return;
    up = false;
    // In the intro's hand the ring stays as you left it; anywhere else it drops back.
    const keep = intro && state.p < INTRO;
    gsap.to(hold, { lift: 0, ...(keep ? {} : { tilt: 0, zoom: 1 }), duration: 1.597, ease: "expo.inOut", overwrite: "auto" });
  };

  addEventListener("pointerdown", (e) => {
    if ((e.target as Element).closest?.("a, button")) return;
    if (!onRing(e.clientX, e.clientY)) {
      putDown();
      return;
    }
    e.preventDefault();
    held = true;
    last = { x: e.clientX, y: e.clientY };
    document.documentElement.classList.add("is-holding");
    if (!up) {
      up = true;
      gsap.to(hold, { lift: 1, duration: 0.987, ease: "expo.out", overwrite: "auto" });
    }
  });

  const release = () => {
    if (!held) return;
    held = false;
    document.documentElement.classList.remove("is-holding");
    putDown();
  };
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") putDown();
  });
  // Scrolling on puts it down (wheel while pressing zooms instead, below).
  addEventListener("scroll", () => {
    if (!held) putDown();
  }, { passive: true });

  addEventListener("pointermove", (e) => {
    if (held) {
      velocity += (e.clientX - last.x) * 0.0018;
      hold.tilt = gsap.utils.clamp(-0.9, 0.7, hold.tilt + (e.clientY - last.y) * 0.004);
      last = { x: e.clientX, y: e.clientY };
    } else {
      hero.classList.toggle("is-over-ring", onRing(e.clientX, e.clientY));
    }
  });

  addEventListener(
    "wheel",
    (e) => {
      if (!held) return;
      e.preventDefault();
      hold.zoom = gsap.utils.clamp(0.6, 2.4, hold.zoom * Math.exp(-e.deltaY * 0.0015));
    },
    { passive: false },
  );

  let written = -1;
  let frame = 0;
  const probe = new Uint8Array(4);

  const ease = gsap.parseEase("power3.inOut");
  const out = gsap.parseEase("expo.out");
  let angle = 0;

  // One pose for the ring: centre (px), outer diameter (px), and how much it may tilt and wobble (0–1).
  type Pose = { x: number; y: number; d: number; free: number; edge: number };

  // push: from high and tilted, down into the O; the O's space opens on the way and shoves the T aside.
  const push = (p: number, o: DOMRect): Pose => {
    const open = gsap.utils.clamp(0, 1, (p - 0.45) / 0.55);
    const gap = ink.slot * open;
    oSlot.style.marginInlineEnd = `${gap - ink.slot}px`;
    // Shift the word by half the closed gap, so "·W" stays put and only the T moves.
    word.style.translate = `${(ink.slot - gap) / 2}px 0`;
    const start = { x: innerWidth / 2, y: innerHeight * 0.4, d: Math.min(innerWidth * 0.62, innerHeight * 0.56) };
    const end = { x: o.left + ink.dx * open, y: o.top + ink.dy, d: ink.size };
    return {
      x: gsap.utils.interpolate(start.x, end.x, p),
      y: gsap.utils.interpolate(start.y, end.y, p),
      d: gsap.utils.interpolate(start.d, end.d, p),
      free: 1 - p,
      edge: 1 - p,
    };
  };

  // gather / reduce: g = 0 is the logo "O·" alone and hero-sized; g = 1 is the finished TO·W.
  // The ring and the dot move as one piece (the dot keeps its place relative to the ring, scaled
  // with it); the T and W come in from the sides over the last part.
  const logo = (g: number, o: DOMRect, heroTop: number): Pose => {
    const R = ink.size / 2;
    // Hero size: the ring about 56% of the screen's height, kept inside 80% of its width.
    const groupUnit = R + ink.dotX + ink.dotR; // the logo's width from the ring's left edge, at k = 1
    const kStart = Math.min((innerHeight * 0.56) / ink.size, (innerWidth * 0.8) / groupUnit);
    const k = gsap.utils.interpolate(kStart, 1, g);
    const end = { x: o.left + ink.dx, y: o.top + ink.dy };
    const start = { x: innerWidth / 2 - (groupUnit * kStart) / 2 + R * kStart, y: heroTop + innerHeight * 0.48 };
    const x = gsap.utils.interpolate(start.x, end.x, g);
    const y = gsap.utils.interpolate(start.y, end.y, g);

    // The dot: its target centre is the ring's centre plus its offset, scaled by k.
    const tx = x + ink.dotX * k - (end.x + ink.dotX);
    const ty = y + ink.dotY * k - (end.y + ink.dotY);
    dotEl.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;

    // T and W slide in from beyond the edges over the last 45%.
    const w = out(gsap.utils.clamp(0, 1, (g - 0.55) / 0.45));
    tEl.style.transform = `translateX(${-(1 - w) * innerWidth * 0.5}px)`;
    wEl.style.transform = `translateX(${(1 - w) * innerWidth * 0.5}px)`;
    tEl.style.opacity = wEl.style.opacity = String(w);

    return { x, y, d: ink.size * k, free: 1 - g, edge: 0 };
  };

  // Scrolled past (and not in the hand), the ring is above the screen and the page covers its layer:
  // after one last frame it stops drawing until the hero comes back (a phone's GPU rests).
  let away = false;
  gsap.ticker.add((time) => {
    const heroBox = hero.getBoundingClientRect();
    if (heroBox.bottom < 0 && !up && hold.lift === 0) {
      if (away) return;
      away = true;
    } else away = false;
    const o = oSlot.getBoundingClientRect();
    const heroTop = heroBox.top;
    // Intro: in the hand at the top, set down over the first part; the sequence runs on the rest.
    const raw = Math.min(state.p / (1 - WRITE), 1);
    const down = intro ? gsap.utils.clamp(0, 1, raw / INTRO) : 1;
    const p = ease(intro ? gsap.utils.clamp(0, 1, (raw - INTRO) / (1 - INTRO)) : raw);
    const pose =
      sequence === "push" ? push(p, o) : sequence === "gather" ? logo(p, o, heroTop) : logo(1 - p, o, heroTop);

    const u = viewHeight / innerHeight;
    const l = Math.max(hold.lift, 1 - ease(down));
    // Set down by the scroll: whatever turn and zoom it was left with is let go (unseen by then).
    if (intro && down >= 1 && !held) {
      hold.tilt = 0;
      hold.zoom = 1;
    }

    // In the hand the engraving is pressed deeper and the metal is silver (an ink ring lightens).
    if (material) {
      material.normalScale.setScalar(1);
      // Settle: the resting colour darkens with the way down (p), so it is ink by the time it sits by the T.
      if (tone === "settle") rest.lerpColors(silver, inkColor, p);
      material.color.lerpColors(rest, heldColor, l);
      // The glow comes up once the ring is close, and breathes slowly, like embers.
      // In the hand: a few seconds of plain metal, then the letters come up and flare as they do,
      // and settle to a faint glow that breathes like embers. Put down, they fade with the lift.
      // Up: the clock runs. Put down: it stops, and is forgotten after GRACE seconds.
      // (Going back counts as put down from the moment you let go.)
      if (l >= 0.95 && !(hold.lift > 0 && !up)) {
        if (heldAt !== null && pausedAt !== null) heldAt += time - pausedAt;
        pausedAt = null;
        heldAt ??= time;
      } else if (heldAt !== null) {
        pausedAt ??= time;
        if (time - pausedAt > GRACE) heldAt = pausedAt = null;
      }
      const since = heldAt === null ? 0 : (pausedAt ?? time) - heldAt;
      const r =
        heldAt === null
          ? reveal.value * Math.min(1, l)
          : smooth01((since - REVEAL_AT) / REVEAL_FOR) * (pausedAt === null ? 1 : Math.min(1, l));
      reveal.value = r;
      const ember = (0.08 + 0.08 * Math.sin(Math.PI * r)) * r * (0.85 + 0.15 * Math.sin(time * 1.3));
      glow.value.copy(glowColor).multiplyScalar(ember);
      const inHand = heldAt !== null && pausedAt === null;
      speak(since, inHand);
    }

    // Held: centred, about one and a half screens high (the band's inside fills the view), tilted to look in.
    const heldScale = Math.min(innerWidth, innerHeight) * 1.5 * u * hold.zoom;
    outer.position.lerpVectors(toWorld(pose.x, pose.y), toWorld(innerWidth / 2, innerHeight * 0.78), l);
    outer.scale.setScalar(THREE.MathUtils.lerp(pose.d * u, heldScale, l));

    // Facing you it reads as an "O"; `edge` tips it back (the push sequence starts tilted), `free`
    // lets it follow the pointer and breathe a little.
    const free = pose.free * (1 - l);
    const baseX =
      THREE.MathUtils.lerp(Math.PI / 2, 1.05, pose.edge) +
      pointer.y * (pose.edge ? 0.35 : 0.12) * free +
      Math.sin(time * 0.6) * 0.06 * free;
    outer.rotation.x = THREE.MathUtils.lerp(baseX, 0.82, l) + hold.tilt * l;
    outer.rotation.y = pointer.x * (pose.edge ? 0.45 : 0.16) * free;
    outer.rotation.z = THREE.MathUtils.lerp(-0.25 * pose.edge, 0, l);

    // In the hand it only turns as you turn it, and comes to rest quickly when you stop, so the
    // engraving you were reading stays in front of you.
    velocity *= held ? 0.9 : THREE.MathUtils.lerp(0.94, 0.85, l);
    angle += 0.004 * (1 - l) + velocity;
    spin.rotation.y = angle;

    // The page goes quiet behind the held ring, a clean paper vitrine; the wordmark steps back.
    backdrop.style.opacity = String(l);
    // In the hand it rises above the page (sections that scroll over the hero), below the header.
    document.documentElement.classList.toggle("is-ring-lifted", l > 0.001);
    credit.style.opacity = String(gsap.utils.clamp(0, 1, (l - 0.5) * 2));
    if (l <= 0.5) credit.classList.remove("is-on-ring");
    word.style.opacity = String(1 - l);

    // The scribble: the scroll after the ring sits holds the pen.
    if (scribbleEl && WRITE) {
      const w = gsap.utils.clamp(0, 1, (state.p - (1 - WRITE)) / WRITE);
      if (w !== written) {
        written = w;
        // The words (and, with the hallmark, a beat and the hallmark).
        const wordEnd = stampEl ? 0.48 : 1;
        scribbleEl.dispatchEvent(new CustomEvent("scribble:progress", { detail: Math.min(1, w / wordEnd) }));
        if (stampEl && !heroSeen) drawStamp(gsap.utils.clamp(0, 1, (w - 0.53) / 0.47));
      }
      // It sits over the ring's layer: out of the way while the ring is in the hand.
      scribbleEl.style.opacity = String(1 - l);
      // The hallmark rides on the ring (its outer edge is the box's edge).
      if (stampEl) {
        const h = hero.getBoundingClientRect();
        stampEl.style.left = `${pose.x - h.left - pose.d / 2}px`;
        stampEl.style.top = `${pose.y - h.top - pose.d / 2}px`;
        stampEl.style.width = stampEl.style.height = `${pose.d}px`;
        stampEl.style.opacity = String(1 - l);
      }
    }

    // Screen circle for hit testing (outer diameter = scale).
    screen.x = innerWidth / 2 + outer.position.x / u;
    screen.y = innerHeight / 2 - outer.position.y / u;
    screen.r = outer.scale.x / u / 2;

    renderer.render(scene, camera);
    // The first frame with everything in place: lift the curtain.
    if (measured && !curtain.classList.contains("is-up")) lift();

    // The lines turn white where the ring passes behind them: right after drawing, read the
    // ring's layer at a few points along the line (its alpha is the ring), every few frames.
    if (l > 0.5 && ++frame % 4 === 0 && creditLine.textContent) {
      const r = creditLine.getBoundingClientRect();
      const gl = renderer.getContext();
      const dpr = renderer.getPixelRatio();
      const y = Math.round((innerHeight - (r.top + r.height / 2)) * dpr);
      let on = 0;
      for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        gl.readPixels(Math.round((r.left + r.width * f) * dpr), y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe);
        if (probe[3] > 128) on++;
      }
      credit.classList.toggle("is-on-ring", on >= 3);
    }
  });
}
