/** The concept lab: one prototype per direction. Order = numbering. */
export const studies = [
  { slug: "flytande-silver", title: "Flytande silver", idea: "En ring i realtids-3D, krom mot stor typografi. Dra för att vrida." },
  { slug: "gjutning", title: "Gjutning", idea: "Kvicksilverdroppar som flyter ihop till en ring när du scrollar. Raymarchad metall." },
  { slug: "rummet", title: "Rummet", idea: "Kameran färdas genom en korridor av smycken. Bilderna får färg när de kommer nära." },
  { slug: "vax", title: "Vax → silver", idea: "Bilderna börjar som matt vax och smälter fram till blankt silver när de kommer in." },
  { slug: "relief", title: "Relief", idea: "Mörkt rum, en ficklampa. Fotots ljushet blir en yta du belyser med markören." },
  { slug: "raster", title: "Raster", idea: "1-bit dithering. Bilderna löses upp i punkter och klarnar runt markören." },
  { slug: "typ", title: "Kinetisk typ", idea: "Ingen WebGL. Stor typografi som rör sig med scrollen; bilden följer markören." },
  { slug: "forvandling", title: "Förvandling", idea: "Bilden i rutnätet växer till produktsidan, en sammanhängande rörelse." },
] as const;

export type Study = (typeof studies)[number];
