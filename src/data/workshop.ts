import type { ImageMetadata } from "astro";
import { courses } from "./courses";
import room from "../assets/img/workshop/DSC_7722.avif";
import shelves from "../assets/img/workshop/DSC_7711.avif";
import table from "../assets/img/workshop/DSC_7707.avif";
import drinks from "../assets/img/workshop/DSC_7689.avif";
import snacks from "../assets/img/workshop/DSC_7685.avif";
import working from "../assets/img/workshop/DSC_7726.avif";
import hands from "../assets/img/workshop/DSC_7729.avif";
import glass from "../assets/img/workshop/DSC_7731.avif";
import wax from "../assets/img/workshop/DSC_7700.avif";

/** The one course: the silver ring. */
export const course = courses[0];
export const openDates = course.dates.filter((date) => date.open);

/** Photos from an evening, in the order it goes: the room, the table, the food, the work, the ring. */
export const evening: { src: ImageMetadata; alt: string }[] = [
  { src: room, alt: "Lokalen i kvällsljus: en lampa av rispapper, en inramad bild och en vas med torkade blommor." },
  { src: shelves, alt: "Hyllor med keramikskålar och koppar i varmt ljus." },
  { src: table, alt: "Ett långbord dukat för workshop, med arbetsbrädor, verktyg och vax på varje plats." },
  { src: drinks, alt: "Flaskor med vin och läsk mot en vit vägg." },
  { src: snacks, alt: "Tilltugg på en bänk: oliver, tomater, ost och knäckebröd." },
  { src: working, alt: "Deltagare formar sina ringar i vax vid bordet, bland verktyg, ljus och vinglas." },
  { src: hands, alt: "Händer som filar en ring i vax mot en bräda, med verktyg och ett glas vin intill." },
  { src: glass, alt: "Ett glas vin på arbetsbordet, med verktyg och små vaxringar runt omkring." },
  { src: wax, alt: "En blå ring i vax i en liten keramikskål på en träbräda." },
];
