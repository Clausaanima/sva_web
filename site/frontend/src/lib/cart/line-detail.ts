import type { CartLine } from "@/stores/cart";

const CATALOG_IMAGE_PRODUCT_ID =
  /^\/catalog\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\//i;

/** UUID товара из пути вида `/catalog/{productId}/000.jpg`. */
export function productIdFromImageUrl(
  imageUrl: string | null | undefined,
): string | null {
  if (!imageUrl?.trim()) {
    return null;
  }
  const match = imageUrl.trim().match(CATALOG_IMAGE_PRODUCT_ID);
  return match?.[1] ?? null;
}

export function resolveCartLineProductId(line: CartLine): string | null {
  if (line.productId?.trim()) {
    return line.productId.trim();
  }
  return productIdFromImageUrl(line.imageUrl);
}

export function cartLineDetailHref(line: CartLine): string | null {
  const productId = resolveCartLineProductId(line);
  if (!productId) {
    return null;
  }
  const scope = line.isPreorder ? "transit" : "in_stock";
  return `/catalog/${productId}?scope=${scope}`;
}
