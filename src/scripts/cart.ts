import { shop } from "../config/shop";

/** One cart row: a piece in one size. Names and prices are looked up, never stored. */
export type CartLine = { id: string; size: string; qty: number };

const KEY = "tw-cart-v1";
const CHANGE = "cart:change";
const OPEN = "cart:open";

export function read(): CartLine[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function write(lines: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(lines));
  dispatchEvent(new CustomEvent(CHANGE));
}

const clamp = (qty: number) => Math.max(0, Math.min(shop.maxQuantity, Math.round(qty)));

export function setQty(id: string, size: string, qty: number) {
  const lines = read();
  const line = lines.find((l) => l.id === id && l.size === size);
  if (line) line.qty = clamp(qty);
  else if (qty > 0) lines.push({ id, size, qty: clamp(qty) });
  write(lines.filter((l) => l.qty > 0));
}

export function add(id: string, size: string) {
  const current = read().find((l) => l.id === id && l.size === size)?.qty ?? 0;
  setQty(id, size, current + 1);
}

export const clear = () => write([]);
export const count = () => read().reduce((sum, l) => sum + l.qty, 0);

/** Runs on any change, including changes made in another tab. */
export function onChange(fn: () => void) {
  addEventListener(CHANGE, fn);
  addEventListener("storage", (event) => event.key === KEY && fn());
}

export const open = () => dispatchEvent(new CustomEvent(OPEN));
export const onOpen = (fn: () => void) => addEventListener(OPEN, fn);
