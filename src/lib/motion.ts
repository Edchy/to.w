import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Smooth scroll, driven by GSAP's ticker so ScrollTrigger and Lenis share one clock. */
export const lenis = reduced ? null : new Lenis({ lerp: 0.09 });
if (lenis) {
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/** Read a duration token (e.g. "--duration-610") in seconds, so JS motion uses the same system as CSS. */
export const dur = (token: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token)) / 1000;

/** Pointer position, normalised to −1…1 with eased follow, shared by every prototype. */
export const pointer = { x: 0, y: 0, tx: 0, ty: 0, px: innerWidth / 2, py: innerHeight / 2 };
addEventListener("pointermove", (e) => {
  pointer.px = e.clientX;
  pointer.py = e.clientY;
  pointer.tx = (e.clientX / innerWidth) * 2 - 1;
  pointer.ty = -((e.clientY / innerHeight) * 2 - 1);
});
gsap.ticker.add(() => {
  pointer.x += (pointer.tx - pointer.x) * 0.08;
  pointer.y += (pointer.ty - pointer.y) * 0.08;
});

export { gsap, ScrollTrigger };
