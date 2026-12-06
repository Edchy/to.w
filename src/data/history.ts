import type { ImageMetadata } from "astro";
import hoopBox from "../assets/img/history/hoop-box.avif";
import hoopFingers from "../assets/img/history/hoop-fingers.avif";
import hoopCover from "../assets/img/history/hoop-cover.avif";
import gazaReel from "../assets/img/history/gaza-reel.mp4";
import gazaPoster from "../assets/img/history/gaza-poster.jpg";
import gazaNecklace from "../assets/img/history/gaza-necklace.jpeg";
import typEttHand from "../assets/img/history/typ-ett-hand.avif";
import typEttStripes from "../assets/img/history/typ-ett-stripes.avif";
import typEttPaper from "../assets/img/history/DSC_7793.avif";
import typEttKnot from "../assets/img/history/DSC_7840.avif";

/**
 * Earlier collaborations, shown on the homepage under "Tidigare samarbeten" (newest first). The texts
 * are hers, from earlier versions of the site. In `text`, {name} becomes the link of the same name in
 * `people`. Media: photos, or a video with its poster (played in place).
 */
export type Media = { src: ImageMetadata; alt: string } | { video: string; poster: ImageMetadata; alt: string };
export type PastCollab = {
  slug: string;
  title: string;
  /** The card's heading; without one, the heading is the people's names. A first name in {…} links to that person. */
  heading?: string;
  people: { name: string; href: string }[];
  text: string;
  more?: { label: string; href: string };
  media: Media[];
};

export const history: PastCollab[] = [
  {
    slug: "typ-ett",
    title: "Typ Ett",
    people: [{ name: "Barndiabetesfonden", href: "https://webbshop.barndiabetesfonden.se/produkter/knut-ring-silver" }],
    text: "En tunn ring med en knut högst upp, designad för {Barndiabetesfonden}. Alla intäkter går till forskning om typ 1-diabetes. Projektet ligger mig varmt om hjärtat som mamma till en typ etta.",
    media: [
      { src: typEttHand, alt: "Knutringen på en hand." },
      { src: typEttKnot, alt: "Knutringen på nära håll, knuten framåt, mot en gråblå bakgrund." },
      { src: typEttPaper, alt: "Knutringen liggande på ett ljust papper." },
      { src: typEttStripes, alt: "En hand med knutringen mot en randig bakgrund." },
    ],
  },
  {
    slug: "victor-gaza",
    title: "Barnen i Gaza",
    heading: "Gaza & {Viktor}",
    people: [{ name: "Viktor Telegin", href: "https://www.instagram.com/vtelegin" }],
    text: "Ett halsband graverat i återvunnet sterling silver, gjort tillsammans med {Viktor Telegin}. 20 exemplar, och alla intäkter gick till Rädda Barnen och deras arbete för barn i Gaza.",
    more: { label: "Se reel ↗", href: "https://www.instagram.com/reel/DRMmx_ODFXL/" },
    media: [
      { video: gazaReel, poster: gazaPoster, alt: "Viktor Telegin berättar om halsbandet." },
      { src: gazaNecklace, alt: "Gaza-halsbandet: ett graverat hänge på en silverkedja." },
    ],
  },
  {
    slug: "hoop-hoop",
    title: "hoop hoop",
    people: [
      { name: "Broder John", href: "https://open.spotify.com/artist/66iUd3sGrtkATTS7FHWPe4" },
      { name: "Hoopdiggas", href: "https://www.hoopdiggas.com/" },
    ],
    text: "Jag hade äran att få göra ett par ringar åt {Broder John} och {Hoopdiggas}, för hand i sterling silver precis som allt annat jag gör.",
    media: [
      { src: hoopFingers, alt: "Ringarna på två fingrar." },
      { src: hoopBox, alt: "En av ringarna i sin ask." },
      { src: hoopCover, alt: "Omslaget till Broder Johns Följ inte mig." },
    ],
  },
];
