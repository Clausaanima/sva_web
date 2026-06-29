import type { CartLine } from "@/stores/cart";

export function formatRubAmount(amount: number): string {
  const value = Number.isFinite(amount) ? Math.round(amount) : 0;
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
