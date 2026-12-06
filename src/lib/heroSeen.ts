// The hero's reveal plays once per tab (sessionStorage). Back on the front page after that, the mark
// stands finished and only its hallmark is struck again, quickly (RingMark.astro, scripts/ring.ts).
const KEY = "tw-hero-seen";
export const heroSeen = (() => {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
})();
export const markHeroSeen = () => {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {}
};
// The strike on the way back, in seconds.
export const RESTAMP = 1.597;
