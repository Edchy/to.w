import type { ImageMetadata } from "astro";
import necklace from "../assets/img/collaboration/chronic-but-iconic-necklace.jpg";
import pendant from "../assets/img/collaboration/chronic-but-iconic-pendant.jpg";
import chain from "../assets/img/collaboration/chronic-but-iconic-chain.jpg";
import knot from "../assets/img/collaboration/barndiabetesfonden-knot.png";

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
  price: string;
  /** One line after the price: material, size, delivery. */
  facts: string;
  order: { subject: string; body: string };
  photos: { src: ImageMetadata; alt: string }[];
  /**
   * A mark laid over the photos in the brand blue (its file is used as a shape), revealed left to right
   * as you scroll. With `end`, a thread grows out of the partner link's underline and joins the mark
   * there, so link, thread and mark read as one line:
   *   at    — the loose end, as fractions of the image (x, y);
   *   dir   — the way the line runs on from it into the mark (x, y);
   *   width — the line's thickness there, as a fraction of the image's height.
   */
  mark?: {
    src: ImageMetadata;
    alt: string;
    end?: { at: [number, number]; dir: [number, number]; width: number };
  };
};

export const collabs: Collab[] = [
  {
    slug: "chronic-but-iconic",
    title: ["Chronic", "but", "*Iconic*"],
    titleLines: [1, 2],
    partner: { name: "Domino Stålvant", href: "https://www.instagram.com/dominostalvant/" },
    story:
      "Ett halsband för Barndiabetesfonden, gjort tillsammans med {partner}. Berlocken bär orden chronic but iconic: det går att leva med en kronisk sjukdom och ändå vara stark, stolt och helt unik. 240 kr av varje halsband går direkt till fonden.",
    price: "850 kr",
    facts: "inkl. frakt. Berlock i återvunnet sterling silver, ca 15 × 15 mm, kedja 45 cm. Leverans ca 2–3 veckor.",
    order: {
      subject: "Beställning: Chronic but Iconic",
      body: ["Jag vill beställa halsbandet Chronic but Iconic (850 kr inkl. frakt).", "", "Antal: 1", "Namn:", "Leveransadress:"].join("\r\n"),
    },
    photos: [
      { src: necklace, alt: "Chronic but Iconic-halsbandet: en rund berlock i silver på en tunn kedja." },
      { src: pendant, alt: "Berlocken på nära håll, med orden chronic but iconic ingraverade." },
      { src: chain, alt: "Hänget på sin silverkedja mot en blågrå bakgrund." },
    ],
    mark: {
      src: knot,
      alt: "Barndiabetesfondens symbol: ett rep med en knut.",
      end: { at: [0.018, 0.9403], dir: [1, 0.08], width: 0.106 },
    },
  },
];
