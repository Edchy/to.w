/** A long description cut to the whole sentences that fit in 160 characters (Nyheter, a piece's opening). */
const MAX = 160;
export const short = (text: string) => {
  if (text.length <= MAX) return text;
  // Sentences, with a lone word ending in a full stop ("Obs.", "Ca.") joined to the one after it: it
  // is an abbreviation, not a sentence to end on.
  const sentences: string[] = [];
  let carry = "";
  for (const { segment } of new Intl.Segmenter("sv", { granularity: "sentence" }).segment(text)) {
    if (segment.trim().split(/\s+/).length < 2) carry += segment;
    else {
      sentences.push(carry + segment);
      carry = "";
    }
  }
  if (carry) sentences.push(carry);
  let out = "";
  for (const sentence of sentences) {
    if ((out + sentence).trim().length > MAX) break;
    out += sentence;
  }
  return out.trim() || `${text.slice(0, text.lastIndexOf(" ", MAX))}…`;
};
