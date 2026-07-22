import type { CartLine } from "@/stores/cart";

/** API may send Decimal as JSON string after H0-3; Number.isFinite("1650") is false. */
export function toRubNumber(amount: number | string | null | undefined): number {
  const n = typeof amount === "number" ? amount : Number(amount);
  return Number.isFinite(n) ? n : 0;
}

export function formatRubAmount(amount: number | string | null | undefined): string {
  const value = Math.round(toRubNumber(amount));
  return `${value.toLocaleString("ru-RU")} ₽`;
}

export function lineSubtotalRub(line: CartLine): number {
  return line.priceRub * line.quantity;
}

export function cartSubtotalRub(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + lineSubtotalRub(line), 0);
}

export function cartItemCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}
