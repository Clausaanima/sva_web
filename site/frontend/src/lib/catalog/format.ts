import type { CatalogProduct } from "./types";

export function formatPriceRub(price: number): string {
  const value = Number.isFinite(price) ? Math.round(price) : 0;
  return `${value.toLocaleString("ru-RU")} ₽ / шт`;
}

export function stockLabel(stock: number): string {
  if (stock <= 0) {
    return "Нет в наличии";
  }
  if (stock < 30) {
    return "Ограничено";
  }
  return "В наличии";
}

export function formatStockCount(stock: number): string {
  if (stock <= 0) {
    return "Нет на складе";
  }
  return `Остаток: ${stock.toLocaleString("ru-RU")} шт`;
}

/** Текстовые теги под фото (хит/новинка — только бейджи на фото). */
export function productTags(_product: CatalogProduct): string[] {
  return [];
}

/** Строка meta на карточке PLP: гамма и страна (без упаковки — она в qty). */
export function productCardMeta(product: CatalogProduct): string {
  const parts: string[] = [];
  if (product.color_name) {
    parts.push(product.color_name);
  }
  if (product.country) {
    parts.push(product.country);
  }
  return parts.join(" · ") || "—";
}

/** Подзаголовок на PDP: страна и гамма. */
export function productPdpSubtitle(product: CatalogProduct): string {
  const parts: string[] = [];
  if (product.country) {
    parts.push(product.country);
  }
  if (product.color_name) {
    parts.push(`Гамма: ${product.color_name}`);
  }
  return parts.join(" · ");
}

export { DEFAULT_PACK_QUANTITY, formatPackingLabel } from "./packing";
