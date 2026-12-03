import * as THREE from "three";
import { gsap, pointer, reduced } from "./motion";

export const supportsWebGL = (() => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
})();

/** Whether a prototype should run its WebGL layer at all. Otherwise the plain DOM stays. */
export const canRun = supportsWebGL && !reduced;

/** A colour token resolved to sRGB 0–1 (the canvas 2D context converts oklch for us). */
export function tokenColor(token: string): THREE.Color {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return new THREE.Color(r / 255, g / 255, b / 255);
}

/** Shared GLSL. Textures are sampled raw (sRGB in, sRGB out), so colours match the <img>. */
export const glsl = /* glsl */ `
  // object-fit: cover, in UV space
  vec2 cover(vec2 uv, vec2 plane, vec2 image) {
    float rp = plane.x / plane.y;
    float ri = image.x / image.y;
    vec2 s = rp > ri ? vec2(1.0, ri / rp) : vec2(rp / ri, 1.0);
    return (uv - 0.5) * s + 0.5;
  }

  float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
    return v;
  }

  // 8×8 ordered dither threshold, 0–1
  float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }
`;

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export type Plane = {
  img: HTMLImageElement;
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  rect: DOMRect;
};

type LayerOptions = {
  fragment: string;
  /** Extra uniforms per image. */
  uniforms?: (img: HTMLImageElement) => Record<string, THREE.IUniform>;
  /** Called per visible plane, per frame. */
  update?: (plane: Plane, time: number) => void;
  /** Animate uHover on the image's link (or the image itself). Default true. */
  hover?: boolean;
};

/**
 * Paints every given <img> with a shader, on one fixed canvas, exactly where the <img> sits.
 * The <img> keeps layout, alt text and clicks; it only turns transparent once its texture is ready.
 */
export function imageLayer(canvas: HTMLCanvasElement, imgs: HTMLImageElement[], options: LayerOptions) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, 1, -10, 10);
  const geometry = new THREE.PlaneGeometry(1, 1, 1, 1);
  const loader = new THREE.TextureLoader();

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.left = 0;
    camera.right = innerWidth;
    camera.top = 0;
    camera.bottom = -innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener("resize", resize);

  const planes: Plane[] = imgs.map((img) => {
    const uniforms: Record<string, THREE.IUniform> = {
      uTex: { value: null },
      uPlane: { value: new THREE.Vector2(1, 1) },
      uImage: { value: new THREE.Vector2(Number(img.dataset.w) || 1, Number(img.dataset.h) || 1) },
      uMouse: { value: new THREE.Vector2(-10, -10) },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uProgress: { value: 0 },
      uDpr: { value: renderer.getPixelRatio() },
      ...options.uniforms?.(img),
    };
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: `precision highp float;\n${glsl}\n${options.fragment}`,
      uniforms,
      transparent: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);

    loader.load(img.currentSrc || img.src, (texture) => {
      texture.minFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
      uniforms.uTex.value = texture;
      uniforms.uImage.value.set(texture.image.width, texture.image.height);
      img.style.opacity = "0";
    });

    if (options.hover !== false) {
      const target = img.closest("a") ?? img;
      target.addEventListener("pointerenter", () => gsap.to(uniforms.uHover, { value: 1, duration: 0.61, ease: "expo.out" }));
      target.addEventListener("pointerleave", () => gsap.to(uniforms.uHover, { value: 0, duration: 0.987, ease: "expo.out" }));
    }

    return { img, mesh, uniforms, rect: img.getBoundingClientRect() };
  });

  const frame = (time: number) => {
    for (const plane of planes) {
      const rect = (plane.rect = plane.img.getBoundingClientRect());
      const visible = plane.uniforms.uTex.value && rect.bottom > 0 && rect.top < innerHeight && rect.width > 0;
      plane.mesh.visible = !!visible;
      if (!visible) continue;
      plane.mesh.position.set(rect.left + rect.width / 2, -(rect.top + rect.height / 2), 0);
      plane.mesh.scale.set(rect.width, rect.height, 1);
      plane.uniforms.uPlane.value.set(rect.width, rect.height);
      plane.uniforms.uMouse.value.set((pointer.px - rect.left) / rect.width, 1 - (pointer.py - rect.top) / rect.height);
      plane.uniforms.uTime.value = time;
      options.update?.(plane, time);
    }
    renderer.render(scene, camera);
  };
  gsap.ticker.add(frame);

  return { renderer, planes };
}
