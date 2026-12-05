declare module "hersheytext" {
  type Glyph = { name: string; width: number; d: string };
  const hershey: { getFontData(name: string): { getChar(c: string): Glyph | null } };
  export default hershey;
}
