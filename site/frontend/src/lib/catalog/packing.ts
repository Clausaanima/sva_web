import type { CatalogProduct } from "./types";

export const DEFAULT_PACK_QUANTITY = 25;
export const DEFAULT_PACK_TYPE = "пачка";

export function productPackQuantity(
  product: Pick<CatalogProduct, "pack_quantity"> | null | undefined,
): number {
  const q = product?.pack_quantity;
  if (typeof q === "number" && Number.isFinite(q) && q >= 1) {
    return Math.floor(q);
  }
  return DEFAULT_PACK_QUANTITY;
}

export function formatPackingLabel(
  packQty: number,
  packType?: string | null,
): string {
  const type = packType?.trim() || DEFAULT_PACK_TYPE;
  return `${packQty} шт / ${type}`;
}

/** Максимум стеблей с учётом остатка и кратности пачке. */
export function maxPackOrderQuantity(stock: number, packQty: number): number {
  const step = Math.max(1, packQty);
  if (stock <= 0) {
    return 0;
  }
  return Math.floor(stock / step) * step;
}

/** Ограничение склада для ± пачки; для предзаказа — доступный остаток поставки. */
export function packingStockCap(
  scope: "in_stock" | "transit",
  stock: number | undefined,
  maxPreorder?: number | null,
): number | undefined {
  if (scope === "transit") {
    if (typeof stock === "number" && Number.isFinite(stock) && stock > 0) {
      if (
        typeof maxPreorder === "number" &&
        Number.isFinite(maxPreorder) &&
        maxPreorder > 0
      ) {
        return Math.min(stock, maxPreorder);
      }
      return stock;
    }
    if (
      typeof maxPreorder === "number" &&
      Number.isFinite(maxPreorder) &&
      maxPreorder > 0
    ) {
      return maxPreorder;
    }
    return undefined;
  }
  return stock;
}

/** Следующее количество при ± одной пачке; 0 — убрать из корзины. */
export function stepPackQuantity(
  current: number,
  direction: -1 | 1,
  packQty: number,
  stock?: number,
): number {
  const step = Math.max(1, packQty);
  if (current <= 0 && direction > 0) {
    return step;
  }
  const next = current + direction * step;
  if (next < step) {
    return 0;
  }
  if (stock !== undefined) {
    const max = maxPackOrderQuantity(stock, packQty);
    if (max <= 0) {
      return 0;
    }
    if (next > max) {
      return max;
    }
  }
  return next;
}

export function packCount(totalStems: number, packQty: number): number {
  const step = Math.max(1, packQty);
  if (totalStems <= 0) {
    return 0;
  }
  return totalStems / step;
}

export function packagingHint(packQty: number): string {
  return `Упаковка ${packQty} шт`;
}

/** Короткая метка упаковки на карточке (эталон Float). */
export function packShortLabel(
  packQty: number,
  packType?: string | null,
): string {
  const ptype = (packType?.trim() || DEFAULT_PACK_TYPE).toLowerCase();
  if (ptype.startsWith("пач")) {
    return `пач. ${packQty}`;
  }
  if (ptype.startsWith("кор")) {
    return `кор. ${packQty}`;
  }
  if (ptype.startsWith("уп")) {
    return `уп. ${packQty}`;
  }
  return `${packQty} шт`;
}

/** Короткая подпись лимита предзаказа для PDP и поставок. */
export function maxPreorderHintLabel(maxStems: number): string {
  const n = Math.max(0, Math.floor(maxStems));
  return `Макс. ${n.toLocaleString("ru-RU")} стеблей`;
}

export type OrderQuantityLimit = {
  packQuantity: number;
  stockQuantity?: number;
  isPreorder?: boolean;
  maxPreorderQuantity?: number | null;
};

/** Ограничивает количество остатком (или лимитом предзаказа) и кратностью пачки. */
export function clampOrderQuantity(
  requested: number,
  limits: OrderQuantityLimit,
): number {
  if (requested <= 0) {
    return 0;
  }
  const step = Math.max(1, limits.packQuantity);
  let cap: number | undefined;
  if (limits.isPreorder) {
    cap = packingStockCap(
      "transit",
      limits.stockQuantity,
      limits.maxPreorderQuantity,
    );
  } else if (limits.stockQuantity !== undefined) {
    cap = packingStockCap("in_stock", limits.stockQuantity);
  }
  let q = requested;
  if (cap !== undefined) {
    const max = maxPackOrderQuantity(cap, step);
    if (max <= 0) {
      return 0;
    }
    q = Math.min(q, max);
  }
  q = Math.floor(q / step) * step;
  return q >= step ? q : 0;
}

export function clampCartLineQuantity(
  line: Pick<
    OrderQuantityLimit,
    "packQuantity" | "stockQuantity" | "isPreorder" | "maxPreorderQuantity"
  >,
  requested: number,
): number {
  return clampOrderQuantity(requested, line);
}

/** true, если +1 пачка не увеличит количество (достигнут потолок остатка). */
export function isAtMaxPackQuantity(
  current: number,
  packQty: number,
  stock?: number,
): boolean {
  if (stock === undefined) {
    return false;
  }
  return stepPackQuantity(current, 1, packQty, stock) === current;
}
