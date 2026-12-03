import type { ImageMetadata } from "astro";
import necklace from "../assets/img/collaboration/chronic-but-iconic-necklace.jpg";
import pendant from "../assets/img/collaboration/chronic-but-iconic-pendant.jpg";
import chain from "../assets/img/collaboration/chronic-but-iconic-chain.jpg";
import onPaper from "../assets/img/collaboration/DSC_7960.avif";
import onOrange from "../assets/img/collaboration/DSC_7961.avif";
import hanging from "../assets/img/collaboration/DSC_7985.avif";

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
  /** The price, shown large beside the button, with a short note after it (e.g. shipping). */
  price: string;
  priceNote?: string;
  /** What it's made of, size, delivery: read at the end of the story. */
  details: string;
  order: { subject: string; body: string };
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
    price: "850 kr",
    priceNote: "inkl. frakt",
    details: "Berlock i återvunnet sterling silver, ca 15 × 15 mm, kedja 45 cm. Leverans ca 2–3 veckor.",
    order: {
      subject: "Beställning: Chronic but Iconic",
      body: ["Jag vill beställa halsbandet Chronic but Iconic (850 kr inkl. frakt).", "", "Antal: 1", "Namn:", "Leveransadress:"].join("\r\n"),
    },
    photos: [
      { src: necklace, alt: "Chronic but Iconic-halsbandet: en rund berlock i silver på en tunn kedja." },
      { src: pendant, alt: "Berlocken på nära håll, med orden chronic but iconic ingraverade." },
      { src: chain, alt: "Hänget på sin silverkedja mot en blågrå bakgrund." },
      { src: onPaper, alt: "Berlocken ensam mot ett ljust papper." },
      { src: onOrange, alt: "Berlocken ensam mot en orange bakgrund." },
      { src: hanging, alt: "Halsbandet hängande mot en mörkblå bakgrund." },
    ],
    knot: { label: "Barndiabetesfondens symbol: en knut." },
  },
];
