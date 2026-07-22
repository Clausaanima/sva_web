"use client";

import { useCallback, useState } from "react";

import { VariantQuickAddSheet } from "@/components/features/catalog/variant-quick-add-sheet";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import { formatPriceRubShort } from "@/lib/catalog/format";
import {
  isAtMaxPackQuantity,
  packingStockCap,
  productPackQuantity,
  stepPackQuantity,
} from "@/lib/catalog/packing";
import type { CatalogProduct } from "@/lib/catalog/types";
import {
  formatCartLineTitle,
  productCartVariantLabel,
  productNeedsVariantPick,
} from "@/lib/catalog/variant-display";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { useCartStore } from "@/stores/cart";
import { useToastStore } from "@/stores/toast";

type UseProductCardCartOptions = {
  product: CatalogProduct;
  scope?: CatalogScope;
  /** Дата «к какой нужны цветы» — включает прямое добавление в корзину «в пути». */
  neededDate?: string | null;
};

export function useProductCardCart({
  product,
  scope = "in_stock",
  neededDate = null,
}: UseProductCardCartOptions) {
  const detailHref = `/catalog/${product.id}?scope=${scope}${
    neededDate ? `&needed=${neededDate.slice(0, 10)}` : ""
  }`;
  const linkId = product.link_id;
  const packQty = productPackQuantity(product);
  const isPreorder = scope === "transit";
  const transitDirectAdd = isPreorder && Boolean(neededDate);
  const cartLine = useCartStore((s) =>
    s.lines.find(
      (l) => l.linkId === linkId && Boolean(l.isPreorder) === isPreorder,
    ),
  );
  const addLine = useCartStore((s) => s.addLine);
  const setLineQuantity = useCartStore((s) => s.setLineQuantity);
  const updateLineMeta = useCartStore((s) => s.updateLineMeta);
  const { loggedIn, requireAuth } = useRequireAuth("cart");

  const [draftQty, setDraftQty] = useState(packQty);
  const [pickerOpen, setPickerOpen] = useState(false);

  const stockCap = packingStockCap(scope, product.stock_quantity);
  const canAdd =
    transitDirectAdd || (!isPreorder && product.stock_quantity > 0);
  const inCart = Boolean(cartLine);
  const displayQty = cartLine?.quantity ?? draftQty;
  const atMax = isAtMaxPackQuantity(displayQty, packQty, stockCap);
  const needsPick = productNeedsVariantPick(product);
  const unitPrice =
    needsPick && product.min_price_rub != null
      ? product.min_price_rub
      : (product.price_rub ?? 0);
  const lineTotal = formatPriceRubShort(unitPrice * displayQty);
  const pricePrefix = needsPick ? "от " : "";

  const cartLabel =
    transitDirectAdd || !isPreorder
      ? inCart
        ? `В корзине · ${lineTotal}`
        : loggedIn
          ? `В корзину · ${pricePrefix}${lineTotal}`
          : `Войти · ${pricePrefix}${lineTotal}`
      : "Выбрать поставку";

  const singleLabel = productCartVariantLabel(product);

  const addToCart = useCallback(
    (opts: {
      linkId: string;
      quantity: number;
      productName: string;
      variantLabel?: string | null;
      priceRub: number;
      stockQuantity: number;
      packQuantity: number;
      transitId?: string | null;
      expectedArrivalDate?: string | null;
      maxPreorderQuantity?: number | null;
    }) => {
      const transitId = opts.transitId ?? undefined;
      if (opts.quantity <= 0) {
        setLineQuantity(opts.linkId, 0, transitId);
        return;
      }
      const payload = {
        linkId: opts.linkId,
        productId: product.id,
        productName: opts.productName,
        variantLabel: opts.variantLabel ?? null,
        imageUrl: product.image_url,
        stockQuantity: opts.stockQuantity,
        quantity: opts.quantity,
        packQuantity: opts.packQuantity,
        priceRub: opts.priceRub,
        isPreorder,
        transitId,
        expectedArrivalDate: opts.expectedArrivalDate ?? null,
        maxPreorderQuantity: opts.maxPreorderQuantity ?? null,
        inTransitAvailable: isPreorder ? true : undefined,
      };
      const existing = useCartStore
        .getState()
        .lines.find(
          (l) =>
            l.linkId === opts.linkId &&
            (l.transitId ?? null) === (transitId ?? null),
        );
      if (existing) {
        setLineQuantity(opts.linkId, opts.quantity, transitId);
        updateLineMeta(
          opts.linkId,
          {
            productId: product.id,
            imageUrl: product.image_url,
            stockQuantity: opts.stockQuantity,
            isPreorder,
            transitId,
            expectedArrivalDate: opts.expectedArrivalDate ?? null,
            maxPreorderQuantity: opts.maxPreorderQuantity ?? null,
            inTransitAvailable: isPreorder ? true : undefined,
          },
          transitId,
        );
      } else {
        addLine(payload);
        // Тост только при первом добавлении (H1-1); +/− количества не триггерят.
        // productName уже через formatCartLineTitle (имя · характеристика) — не дублировать.
        useToastStore.getState().show(`В корзине: ${opts.productName}`);
      }
    },
    [addLine, isPreorder, product.id, product.image_url, setLineQuantity, updateLineMeta],
  );

  const changeByPack = useCallback(
    (direction: -1 | 1) => {
      const base = cartLine?.quantity ?? draftQty;
      const next = stepPackQuantity(base, direction, packQty, stockCap);
      if (cartLine) {
        if (next <= 0) {
          setLineQuantity(linkId, 0, cartLine.transitId);
          setDraftQty(packQty);
        } else {
          setLineQuantity(linkId, next, cartLine.transitId);
        }
        return;
      }
      setDraftQty(next <= 0 ? packQty : next);
    },
    [cartLine, draftQty, linkId, packQty, setLineQuantity, stockCap],
  );

  const commitCart = useCallback(() => {
    if (!canAdd) {
      return;
    }
    if (!requireAuth(detailHref, "cart")) {
      return;
    }
    if (needsPick && !cartLine) {
      setPickerOpen(true);
      return;
    }
    addToCart({
      linkId,
      quantity: displayQty,
      productName: formatCartLineTitle(product.name ?? "Товар", singleLabel),
      variantLabel: singleLabel,
      priceRub: product.price_rub ?? 0,
      stockQuantity: product.stock_quantity ?? 0,
      packQuantity: packQty,
      expectedArrivalDate:
        product.earliest_arrival_date ?? neededDate?.slice(0, 10) ?? null,
    });
  }, [
    addToCart,
    canAdd,
    cartLine,
    detailHref,
    displayQty,
    linkId,
    neededDate,
    needsPick,
    packQty,
    product.earliest_arrival_date,
    product.name,
    product.price_rub,
    product.stock_quantity,
    requireAuth,
    singleLabel,
  ]);

  const variantPicker = (
    <VariantQuickAddSheet
      open={pickerOpen}
      product={product}
      scope={scope}
      quantity={displayQty}
      neededDate={neededDate}
      onClose={() => setPickerOpen(false)}
      onConfirm={(payload) => {
        addToCart({ ...payload, quantity: displayQty });
        setPickerOpen(false);
      }}
    />
  );

  return {
    detailHref,
    packQty,
    canAdd,
    inCart,
    displayQty,
    atMax,
    cartLabel,
    changeByPack,
    commitCart,
    variantPicker,
    transitDirectAdd,
  };
}
