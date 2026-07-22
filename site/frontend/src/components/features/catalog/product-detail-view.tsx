"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useEffect, useMemo, useState, type CSSProperties } from "react";

import { ProductGallery } from "@/components/features/catalog/product-gallery";
import { ProductNotFound } from "@/components/features/catalog/product-not-found";
import { QuantityBuyBar } from "@/components/features/catalog/quantity-buy-bar";
import { PdpSpecTable } from "@/components/features/catalog/pdp-spec-table";
import { TransitShipmentPicker } from "@/components/features/catalog/transit-shipment-picker";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { VariantPicker } from "@/components/features/catalog/variant-picker";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import { formatPriceRubShort } from "@/lib/catalog/format";
import {
  clampOrderQuantity,
  isAtMaxPackQuantity,
  maxPreorderHintLabel,
  packingStockCap,
  productPackQuantity,
  stepPackQuantity,
} from "@/lib/catalog/packing";
import {
  resolvePdpStock,
  cartVariantLabel,
  categoryVariantMode,
  formatCartLineTitle,
  productCartVariantLabel,
} from "@/lib/catalog/variant-display";
import {
  catalogErrorMessage,
  isProductNotFound,
  useCatalogProduct,
  useProductVariants,
} from "@/lib/catalog/queries";
import type { CatalogProduct, ProductVariant, TransitShipment } from "@/lib/catalog/types";
import { findCartLine } from "@/lib/cart/line-key";
import { authRequiredUrl } from "@/lib/auth/access";
import { useClientSession } from "@/lib/auth/use-client-session";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { useCartStore } from "@/stores/cart";
import { cn } from "@/lib/utils";

type AsidePanel = "similar" | "delivery" | null;

type ProductDetailViewProps = {
  params: Promise<{ id: string }>;
  initialProduct?: CatalogProduct;
  initialVariants?: ProductVariant[];
  initialTransitProduct?: CatalogProduct;
  initialTransitVariants?: ProductVariant[];
};

function parseScope(value: string | null): CatalogScope {
  return value === "transit" ? "transit" : "in_stock";
}

export function ProductDetailView({
  params,
  initialProduct,
  initialVariants,
  initialTransitProduct,
  initialTransitVariants,
}: ProductDetailViewProps) {
  const router = useRouter();
  const { id } = use(params);
  const searchParams = useSearchParams();
  const scope = parseScope(searchParams.get("scope"));
  const { loggedIn, ready: sessionReady } = useClientSession();
  const gateReason = scope === "transit" ? "transit" : "cart";
  const { requireAuth } = useRequireAuth(gateReason);

  const useInitialProduct =
    scope === "in_stock" ? initialProduct : initialTransitProduct;
  const useInitialVariants =
    scope === "in_stock" ? initialVariants : initialTransitVariants;
  const { data: product, isLoading, isError, error } = useCatalogProduct(
    id,
    scope,
    useInitialProduct,
  );
  const {
    data: variants,
    isLoading: variantsLoading,
  } = useProductVariants(id, scope, useInitialVariants);

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedShipment, setSelectedShipment] = useState<TransitShipment | null>(
    null,
  );
  const [qty, setQty] = useState(25);
  const [asidePanel, setAsidePanel] = useState<AsidePanel>(null);

  const addLine = useCartStore((s) => s.addLine);
  const setLineQuantity = useCartStore((s) => s.setLineQuantity);
  const updateLineMeta = useCartStore((s) => s.updateLineMeta);
  const cartLines = useCartStore((s) => s.lines);

  const catalogBackHref = scope === "transit" ? "/transit" : "/catalog";

  useEffect(() => {
    if (!sessionReady || scope !== "transit") {
      return;
    }
    if (!loggedIn) {
      router.replace(authRequiredUrl(`/catalog/${id}?scope=transit`, "transit"));
    }
  }, [loggedIn, sessionReady, scope, id, router]);

  useEffect(() => {
    if (!variants?.length) {
      return;
    }
    const firstAvailable =
      variants.find((v) => v.stock_quantity > 0 || v.in_transit) ?? variants[0];
    setSelectedVariant((prev) => {
      if (prev && variants.some((v) => v.link_id === prev.link_id)) {
        return prev;
      }
      return firstAvailable;
    });
  }, [variants]);

  const shipments = useMemo(
    () => selectedVariant?.transit_shipments ?? [],
    [selectedVariant?.transit_shipments],
  );

  useEffect(() => {
    if (scope !== "transit") {
      setSelectedShipment(null);
      return;
    }
    if (!shipments.length) {
      setSelectedShipment(null);
      return;
    }
    setSelectedShipment((prev) => {
      if (prev && shipments.some((s) => s.transit_id === prev.transit_id)) {
        return prev;
      }
      return shipments[0] ?? null;
    });
  }, [scope, selectedVariant?.link_id, shipments]);

  const packQty = productPackQuantity(
    selectedVariant
      ? { pack_quantity: selectedVariant.pack_quantity }
      : product,
  );

  useEffect(() => {
    setQty(packQty);
  }, [selectedVariant?.link_id, packQty]);

  const linkId = selectedVariant?.link_id ?? product?.link_id ?? "";
  const transitId = scope === "transit" ? selectedShipment?.transit_id : undefined;
  const cartLine = findCartLine(cartLines, linkId, transitId);
  const stock = product
    ? scope === "transit" && selectedShipment
      ? selectedShipment.available_quantity
      : resolvePdpStock(product, variants ?? [], selectedVariant)
    : 0;
  const stockCap = packingStockCap(
    scope,
    stock,
    selectedShipment?.max_preorder_quantity,
  );
  const price =
    (scope === "transit" && selectedShipment?.price_rub != null
      ? selectedShipment.price_rub
      : selectedVariant?.price_rub) ?? product?.price_rub ?? 0;
  const canAdd =
    scope === "transit"
      ? Boolean(selectedShipment && stock > 0)
      : stock > 0;

  const similarCategoryHref = useMemo(() => {
    if (!product?.category_id) {
      return catalogBackHref;
    }
    const p = new URLSearchParams();
    p.set("category", product.category_id);
    return `${catalogBackHref}?${p.toString()}`;
  }, [product?.category_id, catalogBackHref]);

  const similarColorHref = useMemo(() => {
    if (!product?.color_name) {
      return catalogBackHref;
    }
    const p = new URLSearchParams();
    p.set("color", product.color_name);
    return `${catalogBackHref}?${p.toString()}`;
  }, [product?.color_name, catalogBackHref]);

  if (scope === "transit" && !sessionReady) {
    return (
      <div className="pdp-etalon theme-light layout-bea photo-round bea-style-tableplain">
        <div className="proto-frame">
          <LoadingState
            title="Проверяем доступ"
            context="product"
            className="max-w-none border-0 bg-transparent py-8"
          />
        </div>
      </div>
    );
  }

  if (scope === "transit" && sessionReady && !loggedIn) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="pdp-etalon theme-light layout-bea photo-round bea-style-tableplain">
        <div className="proto-frame">
          <LoadingState
            title="Открываем карточку товара"
            context="product"
            className="max-w-none border-0 bg-transparent py-8"
          />
        </div>
      </div>
    );
  }

  if (isError) {
    if (isProductNotFound(error)) {
      return <ProductNotFound />;
    }
    return (
      <div className="pdp-etalon theme-light layout-bea photo-round bea-style-tableplain">
        <div className="proto-frame">
          <ErrorState
            title="Карточка недоступна"
            message={catalogErrorMessage(error)}
            illustration="offline"
            secondaryHref={catalogBackHref}
            secondaryLabel="Вернуться в каталог"
            onRetry={() => window.location.reload()}
            className="max-w-none"
          />
        </div>
      </div>
    );
  }

  if (!product) {
    return <ProductNotFound />;
  }

  const longName = (product.name?.length ?? 0) > 25;
  const inCartQty = cartLine?.quantity ?? 0;
  const atMax = isAtMaxPackQuantity(qty, packQty, stockCap);
  const lineTotal = formatPriceRubShort(price * qty);
  const addLabel =
    inCartQty > 0
      ? `В корзине · ${formatPriceRubShort(price * inCartQty)}`
      : loggedIn
        ? `В корзину · ${lineTotal}`
        : `Войти · ${lineTotal}`;

  function handleAdd() {
    if (!product || !canAdd || !linkId) {
      return;
    }
    if (!requireAuth(`/catalog/${id}?scope=${scope}`, gateReason)) {
      return;
    }
    const variant = selectedVariant;
    const mode = categoryVariantMode(product.category_id, {
      available_growths:
        variants?.map((v) => v.growth_cm).filter((g): g is number => g != null) ??
        product.available_growths ??
        [],
      available_sizes:
        variants?.map((v) => v.size).filter((s): s is string => Boolean(s)) ??
        product.available_sizes ??
        [],
      available_weights:
        variants?.map((v) => v.weight_g).filter((w): w is number => w != null) ??
        product.available_weights ??
        [],
    });
    const label = variant
      ? cartVariantLabel(variant, mode)
      : productCartVariantLabel(product);
    const name = formatCartLineTitle(product.name ?? "Товар", label);
    const totalQty = clampOrderQuantity(inCartQty + qty, {
      packQuantity: packQty,
      stockQuantity: stock,
      isPreorder: scope === "transit",
      maxPreorderQuantity: selectedShipment?.max_preorder_quantity,
    });
    if (totalQty <= 0) {
      return;
    }
    const line = {
      linkId,
      productId: product.id,
      productName: name,
      variantLabel: label,
      imageUrl: product.image_url,
      stockQuantity: stock,
      quantity: totalQty,
      packQuantity: packQty,
      priceRub: price,
      isPreorder: scope === "transit",
      transitId: selectedShipment?.transit_id,
      expectedArrivalDate: selectedShipment?.expected_arrival_date ?? null,
      maxPreorderQuantity: selectedShipment?.max_preorder_quantity ?? null,
    };
    if (cartLine) {
      setLineQuantity(linkId, totalQty, transitId);
      updateLineMeta(
        linkId,
        {
          productId: product.id,
          imageUrl: product.image_url,
          stockQuantity: stock,
          isPreorder: scope === "transit",
          transitId: selectedShipment?.transit_id,
          expectedArrivalDate: selectedShipment?.expected_arrival_date ?? null,
          maxPreorderQuantity: selectedShipment?.max_preorder_quantity ?? null,
        },
        transitId,
      );
    } else {
      addLine({ ...line, quantity: totalQty });
    }
  }

  function changeByPack(direction: -1 | 1) {
    setQty((prev) => {
      const next = stepPackQuantity(prev, direction, packQty, stockCap);
      return next <= 0 ? packQty : next;
    });
  }

  return (
    <div
      className="pdp-etalon theme-light layout-bea photo-round bea-style-tableplain"
      style={
        {
          "--photo-radius": "14px",
          "--thumb-radius": "8px",
        } as CSSProperties
      }
    >
      <div className="proto-frame">
        <Link href={catalogBackHref} className="back">
          ← {scope === "transit" ? "Каталог в пути" : "Каталог в наличии"}
        </Link>

        <div className="bea-split">
          <ProductGallery product={product} scope={scope} />

          <div className="bea-info bea-info--tableplain">
            {product.category_name ? (
              <p className="bea-eyebrow">{product.category_name}</p>
            ) : null}

            <div
              className={cn(
                "bea-head bea-head--table",
                longName && "bea-head--table-long",
              )}
            >
              <h1 className="bea-title bea-title--lg">{product.name}</h1>
              <div className="bea-price-col">
                <p className="bea-price">{formatPriceRubShort(price)}</p>
              </div>
            </div>

            <PdpSpecTable
              product={product}
              variants={variants ?? []}
              selectedVariant={selectedVariant}
              selectedShipment={selectedShipment}
              scope={scope}
              categoryId={product.category_id}
            />

            {(variants?.length ?? 0) > 1 ? (
              <VariantPicker
                variants={variants ?? []}
                selectedLinkId={selectedVariant?.link_id ?? null}
                onSelect={(v) => setSelectedVariant(v)}
                categoryId={product.category_id}
                disabled={!canAdd && !variantsLoading}
                loading={variantsLoading}
                variant="bea"
              />
            ) : null}

            {scope === "transit" && shipments.length > 0 ? (
              <TransitShipmentPicker
                shipments={shipments}
                selectedTransitId={selectedShipment?.transit_id ?? null}
                onSelect={setSelectedShipment}
                disabled={variantsLoading}
              />
            ) : null}

            {scope === "transit" &&
            selectedShipment?.max_preorder_quantity != null &&
            selectedShipment.max_preorder_quantity > 0 ? (
              <p className="text-sm text-muted-foreground" data-testid="pdp-max-preorder">
                {maxPreorderHintLabel(selectedShipment.max_preorder_quantity)}
              </p>
            ) : null}

            {!canAdd && !variantsLoading ? (
              <p className="text-sm text-muted-foreground">
                Недоступно для заказа в выбранной характеристике.
              </p>
            ) : null}

            <QuantityBuyBar
              variant="pdp"
              displayQty={qty}
              label={addLabel}
              canAdd={canAdd}
              atMax={atMax}
              disabled={variantsLoading}
              unitPrice={price}
              qtyMax={stockCap ?? stock}
              onDec={() => changeByPack(-1)}
              onInc={() => changeByPack(1)}
              onCommit={handleAdd}
            />

            <div className="bea-aside-wrap" data-aside>
              <div className="bea-aside">
                <button
                  type="button"
                  className={cn("bea-aside-btn", asidePanel === "similar" && "on")}
                  data-aside-toggle="similar"
                  aria-expanded={asidePanel === "similar"}
                  onClick={() =>
                    setAsidePanel((p) => (p === "similar" ? null : "similar"))
                  }
                >
                  Похожие
                </button>
                <button
                  type="button"
                  className={cn("bea-aside-btn", asidePanel === "delivery" && "on")}
                  data-aside-toggle="delivery"
                  aria-expanded={asidePanel === "delivery"}
                  onClick={() =>
                    setAsidePanel((p) => (p === "delivery" ? null : "delivery"))
                  }
                >
                  Доставка
                </button>
              </div>
              {asidePanel === "similar" ? (
                <div className="bea-aside-panel" data-aside-panel="similar">
                  <p className="bea-aside-lead">Подборка в каталоге</p>
                  <ul className="bea-aside-links">
                    <li>
                      <Link href={similarCategoryHref}>
                        В категории «{product.category_name ?? "каталог"}»
                      </Link>
                    </li>
                    {product.color_name ? (
                      <li>
                        <Link href={similarColorHref}>
                          Та же гамма «{product.color_name}»
                        </Link>
                      </li>
                    ) : null}
                  </ul>
                </div>
              ) : null}
              {asidePanel === "delivery" ? (
                <div className="bea-aside-panel" data-aside-panel="delivery">
                  <p>
                    Доставка в выбранный интервал при оформлении заказа. Адрес и
                    дату указываете на шаге оформления.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
