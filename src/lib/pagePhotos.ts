import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";
import { INSTAGRAM_HREF } from "../config/site";
import pendant from "../content/jewelry/chronic-but-iconic/DSC_7961.avif";
import workbench from "../assets/img/instagram/workbench.jpg";
import portrait from "../assets/img/om/portrait.avif";
import flower from "../assets/img/instagram/flower.jpg";

/** Each page's photo, by its link, for the big words that bring a photo with them (the menu, the footer). */
const photos: Record<string, ImageMetadata> = {
  "/smycken/": pendant,
  "/workshop/": workbench,
  "/om/": portrait,
  [INSTAGRAM_HREF]: flower,
};

export const pagePhoto = async (href: string) => {
  const src = photos[href];
  return src ? (await getImage({ src, width: 800, format: "webp" })).src : undefined;
};
