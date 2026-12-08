/**
 * Big words that bring a photo with them: hovering a link with data-photo shows its photo in `img`,
 * which follows the pointer a little behind, leaning as it moves; leaving the link lets it go. With a
 * mouse only (on touch there is no hover to follow). The look is in .hover-photo (global.css).
 */
export function hoverPhoto(root: HTMLElement, img: HTMLImageElement) {
  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;
  let raf = 0;
  const follow = () => {
    x += (tx - x) * 0.14;
    y += (ty - y) * 0.14;
    img.style.translate = `calc(${x}px - 50%) calc(${y}px - 50%)`;
    img.style.rotate = `${Math.max(-8, Math.min(8, (tx - x) * 0.05))}deg`;
    // Runs while the photo shows or is still catching up.
    const moving = Math.abs(tx - x) + Math.abs(ty - y) > 0.5;
    raf = img.classList.contains("is-on") || moving ? requestAnimationFrame(follow) : 0;
  };
  root.addEventListener("pointermove", (e) => {
    tx = e.clientX;
    ty = e.clientY;
    if (!raf && img.classList.contains("is-on")) raf = requestAnimationFrame(follow);
  });
  root.querySelectorAll<HTMLAnchorElement>("[data-photo]").forEach((link) => {
    link.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      if (!img.classList.contains("is-on")) {
        x = tx = e.clientX;
        y = ty = e.clientY;
      }
      img.src = link.dataset.photo!;
      img.classList.add("is-on");
      if (!raf) raf = requestAnimationFrame(follow);
    });
    link.addEventListener("pointerleave", () => img.classList.remove("is-on"));
  });

  // Fetched ahead, once the page has loaded (with a mouse only): fetched on hover, a photo came a
  // moment after its word was hovered. They are small (8–24 KB) and the browser keeps them.
  if (!matchMedia("(hover: hover)").matches) return;
  const warm = () =>
    root.querySelectorAll<HTMLAnchorElement>("[data-photo]").forEach((link) => {
      new Image().src = link.dataset.photo!;
    });
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(warm) : setTimeout(warm, 200));
  if (document.readyState === "complete") idle();
  else addEventListener("load", idle, { once: true });
}
