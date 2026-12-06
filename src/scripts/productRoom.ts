// The front page's room of pieces (components/home/ProductRoom.astro): everything that needs three.js.
// The component fetches this only where the room runs (WebGL, motion allowed, not a phone).
import * as THREE from "three";
import { gsap, lenis, pointer } from "../lib/motion";
import { canRun, glsl, tokenColor } from "../lib/gl";

type Piece = { slug: string; title: string; price: string; isNew: boolean; src: string; cutout: string | null };
const MODES = { farg: 0, form: 1, kalejdoskop: 2 } as const;
const PALETTE = ["--bg-cobalt", "--bg-tomato", "--bg-lime", "--bg-pink", "--bg-ochre"];
// The text on each ground: another colour, never black (as on the collab cards).
const TEXT_ON: Record<string, string> = {
  "--bg-cobalt": "--bg-lime",
  "--bg-tomato": "--bg-lime",
  "--bg-lime": "--logo-blue",
  "--bg-pink": "--logo-blue",
  "--bg-ochre": "--bg-cobalt",
};
// Each card's three colours. The name runs behind the shape, so the shape must stand clear of the
// text: of the palette's other colours (not the ground), the one with the most contrast against it.
const luminance = (token: string) => {
  const c = tokenColor(token).convertSRGBToLinear();
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const colours = (i: number) => {
  const ground = PALETTE[(i + 2) % PALETTE.length];
  const text = TEXT_ON[ground];
  const shape = PALETTE.filter((c) => c !== ground).sort((a, b) => contrast(b, text) - contrast(a, text))[0];
  return { ground, text, shape };
};

document.querySelectorAll<HTMLElement>("[data-proom]").forEach((section) => {
  const pieces: Piece[] = JSON.parse(section.querySelector("[data-proom-data]")!.textContent!);
  if (!canRun || pieces.length === 0 || matchMedia("(max-width: 767px)").matches) return;

  const list = section.querySelector<HTMLElement>("[data-proom-list]")!;
  const track = section.querySelector<HTMLElement>("[data-proom-track]")!;
  const canvas = section.querySelector<HTMLCanvasElement>("[data-proom-canvas]")!;
  list.hidden = true;
  track.hidden = false;

  // Skip the room (the arrow, or E while the room is on screen), the way you are going: down to
  // where the next section starts (the room's bottom edge), or, scrolling up, back until the room
  // has just left the screen at its foot (the section before it in view).
  const arrow = section.querySelector<HTMLElement>("[data-proom-arrow]")!;
  let up = false;
  let lastY = scrollY;
  addEventListener(
    "scroll",
    () => {
      if (scrollY !== lastY) {
        const goingUp = scrollY < lastY;
        if (goingUp !== up) {
          up = goingUp;
          arrow.textContent = up ? "↑" : "↓";
          arrow.parentElement!.toggleAttribute("data-up", up);
        }
      }
      lastY = scrollY;
    },
    { passive: true },
  );
  const skip = () => {
    const r = section.getBoundingClientRect();
    const y = (up ? r.top - innerHeight : r.bottom) + scrollY;
    if (lenis) lenis.scrollTo(y, { duration: 0.6 });
    else scrollTo({ top: y });
  };
  section.querySelector("[data-proom-skip]")!.addEventListener("click", skip);
  addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() !== "e" || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
    const r = track.getBoundingClientRect();
    if (r.top > innerHeight / 2 || r.bottom < innerHeight / 2) return;
    e.preventDefault();
    skip();
  });

  const asked = new URLSearchParams(location.search).get("bakgrund") as keyof typeof MODES | null;
  const mode = asked && asked in MODES ? MODES[asked] : MODES.form;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const paper = tokenColor("--color-bg");
  renderer.setClearColor(paper);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  const GAP = 3.2;
  const START = 4;
  const ASPECT = 1.3; // plane height / width

  const fragment = /* glsl */ `
    precision highp float;
    ${glsl}
    // The card's corners, rounded like the site's (--radius, about 2.5% of a card's width): 1 inside,
    // 0 outside, softened over a pixel.
    float corners(vec2 uv) {
      vec2 b = vec2(0.5, ${ASPECT.toFixed(2)} * 0.5);
      float r = 0.025;
      vec2 q = abs((uv - 0.5) * vec2(1.0, ${ASPECT.toFixed(2)})) - b + r;
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      return 1.0 - smoothstep(-fwidth(d), fwidth(d), d);
    }
    #define PI 3.14159265
    uniform sampler2D uRing;
    uniform vec2 uRingSize;
    uniform float uCut, uMode, uShape, uNear, uFog, uTime, uSeed;
    uniform vec3 uColor, uColor2, uPaper, uText;
    uniform sampler2D uLabel;
    varying vec2 vUv;

    // The ring, contained in a square of side s (plane widths) around c; alpha 0 outside.
    vec4 ring(vec2 p, vec2 c, float s) {
      float a = uRingSize.x / uRingSize.y;
      vec2 size = a > 1.0 ? vec2(s, s / a) : vec2(s * a, s);
      vec2 q = (p - c) / size + 0.5;
      if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return vec4(0.0);
      return texture2D(uRing, q);
    }

    void main() {
      // p: plane coordinates, centred, in plane widths (y up).
      vec2 p = (vUv - 0.5) * vec2(1.0, ${ASPECT.toFixed(2)});
      vec3 bg = uColor;
      // The label (see label() below): r the name, g the sticker, b the sticker's text.
      vec3 label = texture2D(uLabel, vUv).rgb;

      if (uMode > 0.5 && uMode < 1.5) {
        // form: a shape of one colour on another, a little off centre.
        bg = uColor2;
        float inside;
        if (uShape < 0.5) {
          inside = step(length(p - vec2(0.0, 0.06)), 0.4);
        } else if (uShape < 1.5) {
          // an arch: a column with a round top
          vec2 q = p - vec2(0.0, -0.1);
          float body = step(abs(q.x), 0.34) * step(q.y, 0.12) * step(-0.62, q.y);
          float top = step(length(q - vec2(0.0, 0.12)), 0.34);
          inside = max(body, top);
        } else {
          // a blob: a circle whose edge wanders, slowly
          float r = 0.36 + 0.07 * (fbm(vec2(atan(p.y, p.x) * 1.2 + uSeed, uTime * 0.15)) - 0.5) * 2.0;
          inside = smoothstep(r + 0.004, r - 0.004, length(p));
        }
        // The name sits on the ground, behind the shape: the shape overlaps its foot.
        bg = mix(bg, uText, label.r);
        bg = mix(bg, uColor, inside);
      } else if (uMode > 1.5) {
        // kalejdoskop: the ring folded into six mirrored slices around the middle, turning slowly,
        // in the ground's colour and its partner.
        float r = length(p);
        float th = atan(p.y, p.x) + uTime * 0.08;
        float seg = PI / 3.0;
        th = mod(th, 2.0 * seg);
        th = abs(th - seg);
        vec2 k = vec2(cos(th), sin(th)) * r;
        vec4 f = ring(k, vec2(0.18, 0.12), 0.55);
        vec3 metal = mix(uColor2 * 0.6, uColor2 * 1.25, luma(f.rgb));
        bg = mix(uColor, metal, f.a);
      }

      if (uMode < 0.5 || uMode > 1.5) bg = mix(bg, uText, label.r);

      vec4 piece = uCut > 0.5 ? ring(p, vec2(0.0, 0.03), uMode > 1.5 ? 0.62 : 0.72) : vec4(0.0);
      vec3 col = mix(bg, piece.rgb, piece.a);
      // The sticker, over everything: a disc in the text colour, its words in the ground's.
      col = mix(col, uText, clamp(label.g + label.b, 0.0, 1.0));
      col = mix(col, uColor2, label.b);
      // Far off: grey, then into the paper.
      col = mix(vec3(luma(col)), col, uNear);
      gl_FragColor = vec4(mix(uPaper, col, uFog), corners(vUv));
    }
  `;
  // Without a cutout the plane shows the photo itself, covering it.
  const photoFragment = /* glsl */ `
    precision highp float;
    ${glsl}
    // The card's corners, rounded like the site's (--radius, about 2.5% of a card's width): 1 inside,
    // 0 outside, softened over a pixel.
    float corners(vec2 uv) {
      vec2 b = vec2(0.5, ${ASPECT.toFixed(2)} * 0.5);
      float r = 0.025;
      vec2 q = abs((uv - 0.5) * vec2(1.0, ${ASPECT.toFixed(2)})) - b + r;
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      return 1.0 - smoothstep(-fwidth(d), fwidth(d), d);
    }
    uniform sampler2D uRing;
    uniform vec2 uRingSize;
    uniform float uNear, uFog;
    uniform vec3 uPaper, uInk;
    uniform sampler2D uLabel;
    varying vec2 vUv;
    void main() {
      vec3 col = texture2D(uRing, cover(vUv, vec2(1.0, ${ASPECT.toFixed(2)}), uRingSize)).rgb;
      vec3 label = texture2D(uLabel, vUv).rgb;
      vec3 a = luma(col) > 0.5 ? uInk : uPaper;
      vec3 b = luma(col) > 0.5 ? uPaper : uInk;
      col = mix(col, a, clamp(label.r + label.g + label.b, 0.0, 1.0));
      col = mix(col, b, label.b);
      col = mix(vec3(luma(col)), col, uNear);
      gl_FragColor = vec4(mix(uPaper, col, uFog), corners(vUv));
    }
  `;
  const vertex = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

  // Each card's label, drawn once into a texture in the type of the page's own name and price
  // (t-title, t-label), as a poster: the name huge across the top, tucked behind the shape, and the
  // price on a round sticker slapped on the bottom right. On black, one channel per layer, so the
  // edges stay smooth where layers meet: red the name, green the sticker, blue the sticker's words.
  const ink = tokenColor("--color-fg");
  const nameStyle = getComputedStyle(section.querySelector("[data-proom-name]")!);
  const priceStyle = getComputedStyle(section.querySelector("[data-proom-price]")!);
  // Wide enough for a card filling a sharp screen up close.
  const LABEL_W = 2048;
  const label = (piece: Piece) => {
    const c = document.createElement("canvas");
    c.width = LABEL_W;
    c.height = Math.round(LABEL_W * ASPECT);
    const g = c.getContext("2d")!;
    const u = LABEL_W / 100; // 1% of the card's width
    const font = (st: CSSStyleDeclaration, size: number) => {
      g.font = `${st.fontWeight} ${size}px ${st.fontFamily}`;
      g.letterSpacing = `${(parseFloat(st.letterSpacing) || 0) / parseFloat(st.fontSize) * size}px`;
    };
    g.fillStyle = "#000";
    g.fillRect(0, 0, c.width, c.height);
    g.textBaseline = "alphabetic";

    // The name: as wide as the card allows (88%), but no taller than a third of its width.
    font(nameStyle, 100);
    const size = Math.min(34 * u, (88 * u * 100) / g.measureText(piece.title).width);
    font(nameStyle, size);
    const m = g.measureText(piece.title);
    g.fillStyle = "#f00";
    g.fillText(piece.title, 6 * u - m.actualBoundingBoxLeft, 4 * u + m.actualBoundingBoxAscent);

    // The sticker: tilted, its centre a little in from the bottom right corner.
    g.save();
    g.translate(80 * u, c.height - 16 * u);
    g.rotate(-0.21);
    g.fillStyle = "#0f0";
    g.beginPath();
    g.arc(0, 0, 12 * u, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#00f";
    g.textAlign = "center";
    font(priceStyle, 3.6 * u);
    const price = piece.price.toUpperCase();
    if (piece.isNew) {
      g.fillText("NY", 0, -2.2 * u);
      g.fillText(price, 0, 3.6 * u);
    } else {
      g.fillText(price, 0, 1.3 * u);
    }
    g.restore();

    const texture = new THREE.CanvasTexture(c);
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return texture;
  };

  const loader = new THREE.TextureLoader();
  const planes = pieces.map((piece, i) => {
    const uniforms = {
      uRing: { value: null as THREE.Texture | null },
      uRingSize: { value: new THREE.Vector2(1, 1) },
      uCut: { value: 0 },
      uMode: { value: mode },
      uShape: { value: i % 3 },
      uSeed: { value: i * 1.7 },
      uTime: { value: 0 },
      uNear: { value: 0 },
      uFog: { value: 0 },
      uColor: { value: tokenColor(colours(i).shape) },
      uColor2: { value: tokenColor(colours(i).ground) },
      uPaper: { value: paper },
      uInk: { value: ink },
      uText: { value: tokenColor(colours(i).text) },
      uLabel: { value: label(piece) },
    };
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, ASPECT),
      new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: piece.cutout ? fragment : photoFragment, uniforms, transparent: true }),
    );
    scene.add(mesh);
    loader.load(piece.cutout ?? piece.src, (texture) => {
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      uniforms.uRing.value = texture;
      uniforms.uRingSize.value.set(texture.image.width, texture.image.height);
      uniforms.uCut.value = piece.cutout ? 1 : 0;
    });
    return { mesh, uniforms };
  });

  // Hang them alternately left and right, at slightly different heights; on a narrow screen the
  // corridor closes in and they get smaller, so they stay in view.
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const k = Math.min(1, camera.aspect / 0.9);
    planes.forEach(({ mesh }, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      mesh.position.set(side * 0.95 * k, (i % 3) * 0.18 - 0.15, -i * GAP);
      mesh.rotation.y = -side * 0.18;
      mesh.scale.setScalar(1.45 * Math.max(0.6, k));
    });
  };
  // The labels are drawn in the page's font: again once it has loaded.
  const relabel = () => planes.forEach(({ uniforms }, i) => {
    uniforms.uLabel.value.dispose();
    uniforms.uLabel.value = label(pieces[i]);
  });
  document.fonts.ready.then(relabel);
  new ResizeObserver(resize).observe(canvas);
  resize();

  // The piece the link opens (its words are for screen readers: the name and price are on the card),
  // swapped at once: a fade would hide the link from under the pointer.
  const link = section.querySelector<HTMLAnchorElement>("[data-proom-link]")!;
  const ny = section.querySelector<HTMLElement>("[data-proom-ny]")!;
  const name = section.querySelector("[data-proom-name]")!;
  const price = section.querySelector("[data-proom-price]")!;
  let current = 0;
  const show = (i: number) => {
    current = i;
    ny.hidden = !pieces[i].isNew;
    name.textContent = pieces[i].title;
    price.textContent = pieces[i].price;
    link.href = `/smycken/${pieces[i].slug}/`;
  };

  // The card under the pointer is the one a click opens, and it lights up in its colours however far
  // off it is. Found by a ray from the camera through the pointer, each frame (the cards move as you
  // walk), among the cards that are there (not lost in the paper). Nothing under the pointer: a plain
  // cursor, and a click does nothing. Without a pointer (keyboard, screen readers) the link goes to
  // the nearest piece, as before.
  const ray = new THREE.Raycaster();
  const at = new THREE.Vector2();
  let aim: { x: number; y: number } | null = null;
  let hovered: number | null = null;
  const glow = planes.map(() => 0);
  const hit = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    at.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(at, camera);
    const meshes = planes.filter(({ uniforms }) => uniforms.uFog.value > 0.3).map(({ mesh }) => mesh);
    const first = ray.intersectObjects(meshes, false)[0];
    return first ? planes.findIndex(({ mesh }) => mesh === first.object) : null;
  };
  link.addEventListener("pointermove", (e) => (aim = { x: e.clientX, y: e.clientY }));
  link.addEventListener("pointerleave", () => (aim = null));
  link.addEventListener("click", (e) => {
    if (e.detail === 0) return; // a keyboard press: the nearest piece
    const i = hit(e.clientX, e.clientY);
    if (i === null) e.preventDefault();
    else link.href = `/smycken/${pieces[i].slug}/`;
  });

  // Only drawn while on screen; the walk is read from where the track is, each frame.
  let visible = false;
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(track);
  const look = new THREE.Vector3();
  gsap.ticker.add((time) => {
    if (!visible) return;
    const r = track.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    const z = START - p * ((planes.length - 1) * GAP + 1.5);
    camera.position.set(pointer.x * 0.35, pointer.y * 0.2, z);
    look.set(pointer.x * 0.6, pointer.y * 0.3, z - 6);
    camera.lookAt(look);

    hovered = aim ? hit(aim.x, aim.y) : null;
    link.style.cursor = aim && hovered === null ? "default" : "";
    let nearest = current;
    let best = Infinity;
    planes.forEach(({ mesh, uniforms }, i) => {
      const dist = z - mesh.position.z; // > 0 while the piece is ahead
      // three's smoothstep needs min < max (unlike GLSL), so fade-outs are written as 1 − smoothstep.
      uniforms.uFog.value = (1 - THREE.MathUtils.smoothstep(dist, 3, 16)) * THREE.MathUtils.smoothstep(dist, -0.2, 1.2);
      // Lit by being near, or by the pointer (eased in and out).
      glow[i] += ((i === hovered ? 1 : 0) - glow[i]) * 0.15;
      uniforms.uNear.value = Math.max(1 - THREE.MathUtils.smoothstep(dist, 2.6, 5.5), glow[i]);
      uniforms.uTime.value = time;
      if (dist > 1 && dist < best) {
        best = dist;
        nearest = i;
      }
    });
    const target = hovered ?? nearest;
    if (target !== current) show(target);
    renderer.render(scene, camera);
  });
});
