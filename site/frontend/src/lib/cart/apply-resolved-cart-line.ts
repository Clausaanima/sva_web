import { toRubNumber } from "@/lib/cart/format";
import { DEFAULT_PACK_QUANTITY } from "@/lib/catalog/packing";
import {
  cartVariantLabel,
  categoryVariantMode,
  formatCartLineTitle,
} from "@/lib/catalog/variant-display";

/** Payload from POST /api/v1/catalog/resolve-links */
export type ResolvedCartLinePayload = {
  link_id: string;
  product_id: string;
  name: string;
  image_url: string | null;
  stock_quantity: number;
  in_transit: boolean;
  /** number or Decimal JSON string — всегда нормализуем через toRubNumber. */
  price_rub: number | string;
  pack_quantity: number;
  pack_type?: string | null;
  max_preorder_quantity?: number | null;
  characteristic_name?: string | null;
  growth_cm?: number | null;
  size?: string | null;
  weight_g?: number | null;
};

export type CartLineResolvable = {
  linkId: string;
  productId?: string;
  productName: string;
  variantLabel?: string | null;
  imageUrl?: string | null;
  stockQuantity?: number;
  quantity: number;
  packQuantity: number;
  priceRub: number;
  isPreorder?: boolean;
  transitId?: string;
  expectedArrivalDate?: string | null;
  /** Актуальная доступность предзаказа (POST /catalog/resolve-links). */
  inTransitAvailable?: boolean;
  maxPreorderQuantity?: number | null;
};

export function applyResolvedCartLine(
  line: CartLineResolvable,
  row: ResolvedCartLinePayload,
): CartLineResolvable {
  const packQuantity =
    row.pack_quantity >= 1 ? row.pack_quantity : DEFAULT_PACK_QUANTITY;
  const isPreorder = row.in_transit || line.isPreorder;
  const resolvedLabel = cartVariantLabel(
    {
      characteristic_name: row.characteristic_name,
      growth_cm: row.growth_cm,
      size: row.size,
      weight_g: row.weight_g,
    },
    categoryVariantMode(null, {
      available_growths: row.growth_cm != null ? [row.growth_cm] : [],
      available_sizes: row.size ? [row.size] : [],
      available_weights: row.weight_g != null ? [row.weight_g] : [],
    }),
  );
  const baseName = row.name || line.productName;
  const variantLabel = resolvedLabel ?? line.variantLabel ?? null;
  return {
    ...line,
    productId: row.product_id,
    productName: formatCartLineTitle(baseName, variantLabel),
    variantLabel,
    imageUrl: row.image_url ?? line.imageUrl,
    stockQuantity: isPreorder ? line.stockQuantity : row.stock_quantity,
    priceRub: toRubNumber(row.price_rub),
    packQuantity,
    isPreorder,
    inTransitAvailable: row.in_transit,
    maxPreorderQuantity: isPreorder
      ? (row.max_preorder_quantity ?? line.maxPreorderQuantity ?? null)
      : line.maxPreorderQuantity,
  };
}

export function resolvedCartLineChanged(
  before: CartLineResolvable,
  after: CartLineResolvable,
): boolean {
  return (
    before.productId !== after.productId ||
    before.imageUrl !== after.imageUrl ||
    before.stockQuantity !== after.stockQuantity ||
    before.isPreorder !== after.isPreorder ||
    before.inTransitAvailable !== after.inTransitAvailable ||
    before.priceRub !== after.priceRub ||
    before.packQuantity !== after.packQuantity ||
    before.maxPreorderQuantity !== after.maxPreorderQuantity ||
    before.productName !== after.productName ||
    before.variantLabel !== after.variantLabel
  );
}
