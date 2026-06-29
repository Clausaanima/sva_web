import type { CartLine } from "@/stores/cart";

export type CartCheckoutScope = "in_stock" | "transit";

export function splitCartLines(lines: CartLine[]) {
  const stockLines = lines.filter((l) => !l.isPreorder);
  const transitLines = lines.filter((l) => l.isPreorder);
  return { stockLines, transitLines };
}

export function cartHasMixedTypes(lines: CartLine[]): boolean {
  const { stockLines, transitLines } = splitCartLines(lines);
  return stockLines.length > 0 && transitLines.length > 0;
}

export function linesForCheckoutScope(
  lines: CartLine[],
  scope: CartCheckoutScope,
): CartLine[] {
  return scope === "transit"
    ? lines.filter((l) => l.isPreorder)
    : lines.filter((l) => !l.isPreorder);
}

export function cartHref(scope: CartCheckoutScope): string {
  return scope === "transit" ? "/cart/transit" : "/cart/in-stock";
}

export function defaultCartHref(lines: CartLine[]): string {
  const { stockLines, transitLines } = splitCartLines(lines);
  if (transitLines.length > 0 && stockLines.length === 0) {
    return cartHref("transit");
  }
  return cartHref("in_stock");
}

export function checkoutHref(scope: CartCheckoutScope): string {
  return `/checkout?scope=${scope}`;
}

export function checkoutScopeLabel(scope: CartCheckoutScope): string {
  return scope === "transit" ? "Оформить предзаказ" : "Оформить заказ";
}
