import type { ImageMetadata } from "astro";
import necklace from "../content/jewelry/chronic-but-iconic/huvudbild.jpg";
import chain from "../content/jewelry/chronic-but-iconic/chronic-but-iconic-chain.jpg";
import onOrange from "../content/jewelry/chronic-but-iconic/DSC_7961.avif";
import hanging from "../content/jewelry/chronic-but-iconic/DSC_7985.avif";

/**
 * A collaboration, shown on the homepage by the Collab section. Add a new one here and it takes the
 * same layout. Photos: the first is the big one (tall works best), the rest (two or three) stand beside it.
 */
export type Collab = {
  slug: string;
  /** The title, a word per entry; on a phone each word gets its own line. Wrap a word in *…* for italics. */
  title: string[];
  /** Which words share a line from 768 up: e.g. [1, 2] puts the first word alone, the next two together. */
  titleLines: number[];
  partner: { name: string; href: string };
  /** The story; {partner} is where the partner's name goes, as a link. */
  story: string;
  /**
   * The piece it sells: its folder in src/content/jewelry, where its price, size and details live (one
   * source for this card, its own page and the checkout). The card's button puts it in the cart.
   */
  piece: string;
  /** A short note after the price (e.g. shipping). */
  priceNote?: string;
  photos: { src: ImageMetadata; alt: string }[];
  /**
   * A knot drawn freehand in the brand blue: the partner link's underline runs on out of the text,
   * over the photos, ties a knot and leaves off the edge of the screen. `label` names what it is.
   */
  knot?: { label: string };
};

export const collabs: Collab[] = [
  {
    slug: "chronic-but-iconic",
    title: ["Chronic", "but", "*Iconic*"],
    titleLines: [1, 2],
    partner: { name: "Domino Stålvant", href: "https://www.instagram.com/dominostalvant/" },
    story:
      "Ett halsband för Barndiabetesfonden, gjort tillsammans med {partner}. Berlocken bär orden chronic but iconic: det går att leva med en kronisk sjukdom och ändå vara stark, stolt och helt unik. 240 kr av varje halsband går direkt till fonden.",
    piece: "chronic-but-iconic",
    priceNote: "inkl. frakt",
    photos: [
      { src: necklace, alt: "Chronic but Iconic-halsbandet: en rund berlock i silver på en tunn kedja." },
      { src: chain, alt: "Hänget på sin silverkedja mot en blågrå bakgrund." },
      { src: onOrange, alt: "Berlocken ensam mot en orange bakgrund." },
      { src: hanging, alt: "Halsbandet hängande mot en mörkblå bakgrund." },
    ],
    knot: { label: "Barndiabetesfondens symbol: en knut." },
  },
];
