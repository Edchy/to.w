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
  { slug: "utstallning", title: "Utställning", idea: "Samlingen: varje smycke får en egen komposition. Storlekar, beskärningar och djup varierar." },
  { slug: "ljusbord", title: "Ljusbord", idea: "Samlingen: alla bilder på en oändlig yta. Dra och kasta i alla riktningar." },
  { slug: "ringen", title: "Ringen", idea: "Samlingen: en ring av ringar i 3D. Scrolla eller dra för att vrida." },
  { slug: "monografi", href: "/lab/monografi/berg/", title: "Monografi", idea: "Produktsidan som ett uppslag: gyllene snittet, bildsekvens, fakta, nästa smycke." },
  { slug: "objekt", href: "/lab/objekt/berg/", title: "Objekt", idea: "Produktsidan som museiföremål: förstoringsglas, etikett, storlekar som cirklar." },
  { slug: "o-punkt", title: "O· först", idea: "Loggan O· ensam och stor; scrolla så krymper den på plats och T och W glider in." },
  { slug: "o-punkt-kvar", title: "O· kvar", idea: "TO·W först; scrolla så lämnar T och W och O· växer till hjälten." },
  { slug: "typsnitt", title: "Typsnitt", idea: "Mjuka kandidater för ordmärket TO·W, sida vid sida." },
  { slug: "penna", title: "Penna", idea: "Skriv silversmycken för hand; hjälten använder din handstil." },
  { slug: "hem", href: "/lab/hem/", title: "Hem", idea: "Hela startsidan i det nya utseendet: O·, Nyheter, Samarbete, Smycken, kurs, Instagram, sidfot." },
  { slug: "om", href: "/lab/om/", title: "Om", idea: "Om-sidan: hälsningen, verkstadsfilmen som öppnar sig, texten med porträttet." },
  { slug: "workshop", href: "/lab/workshop/", title: "Workshop", idea: "Kurssidan: kursen som uppslag och intresseanmälan." },
  { slug: "bygge", href: "/lab/bygge/", title: "Bygget", idea: "Sajten som den väljs, byggd del för del. Hittills: hjälten från 14." },
] as const satisfies readonly { slug: string; title: string; idea: string; href?: string }[];

export type Study = (typeof studies)[number];

export const studyHref = (study: Study) => ("href" in study ? study.href : `/lab/${study.slug}/`);
