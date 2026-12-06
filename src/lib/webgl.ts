import { reduced } from "./motion";

// On its own, apart from gl.ts: a page asks this before it fetches three.js at all.
export const supportsWebGL = (() => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
})();

/** Whether a prototype should run its WebGL layer at all. Otherwise the plain DOM stays. */
export const canRun = supportsWebGL && !reduced;
