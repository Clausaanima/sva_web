import type { CatalogProduct } from "./types";
import { catalogCardGrowthLabel } from "./variant-display";

function toRubNumber(price: number | string | null | undefined): number {
  const n = typeof price === "number" ? price : Number(price);
  return Number.isFinite(n) ? n : 0;
}

export function formatPriceRub(price: number | string | null | undefined): string {
  const value = Math.round(toRubNumber(price));
  return `${value.toLocaleString("ru-RU")} ₽ / шт`;
}

/** Цена без «/ шт» — карточки каталога и PDP (эталон). */
export function formatPriceRubShort(price: number | string | null | undefined): string {
  const value = Math.round(toRubNumber(price));
  return `${value.toLocaleString("ru-RU")} ₽`;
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

/** Строка meta на карточке PLP: ростовка и гамма (как в эталоне). */
export function productCardMeta(product: CatalogProduct): string {
  const parts: string[] = [catalogCardGrowthLabel(product)];
  if (product.color_name) {
    parts.push(product.color_name);
  }
  return parts.join(" · ");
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
