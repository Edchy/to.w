/** A long description cut to the whole sentences that fit in 160 characters (Nyheter, a piece's opening). */
const MAX = 160;
export const short = (text: string) => {
  if (text.length <= MAX) return text;
  let out = "";
  for (const { segment } of new Intl.Segmenter("sv", { granularity: "sentence" }).segment(text)) {
    if ((out + segment).trim().length > MAX) break;
    out += segment;
  }
  return out.trim() || `${text.slice(0, text.lastIndexOf(" ", MAX))}…`;
};
