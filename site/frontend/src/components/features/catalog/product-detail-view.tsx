"use client";

import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { ProductGallery } from "@/components/features/catalog/product-gallery";
import { ProductNotFound } from "@/components/features/catalog/product-not-found";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { ProductPromoBadges } from "@/components/features/catalog/product-promo-badges";
import { VariantPicker } from "@/components/features/catalog/variant-picker";
import { Button, buttonVariants } from "@/components/ui/button";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import {
  formatPriceRub,
  formatStockCount,
  productPdpSubtitle,
} from "@/lib/catalog/format";
import {
  clampOrderQuantity,
  isAtMaxPackQuantity,
  packagingHint,
  packingStockCap,
  productPackQuantity,
  stepPackQuantity,
} from "@/lib/catalog/packing";
import {
  catalogErrorMessage,
  isProductNotFound,
  useCatalogProduct,
  useProductVariants,
} from "@/lib/catalog/queries";
import type { CatalogProduct, ProductVariant } from "@/lib/catalog/types";
import { authRequiredUrl } from "@/lib/auth/access";
import { useClientSession } from "@/lib/auth/use-client-session";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { useCartStore } from "@/stores/cart";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "desc", label: "Описание" },
  { id: "delivery", label: "Доставка" },
] as const;

type ProductDetailViewProps = {
  params: Promise<{ id: string }>;
  initialProduct?: CatalogProduct;
  initialVariants?: ProductVariant[];
};

function parseScope(value: string | null): CatalogScope {
  return value === "transit" ? "transit" : "in_stock";
}

export function ProductDetailView({
  params,
  initialProduct,
  initialVariants,
}: ProductDetailViewProps) {
  const router = useRouter();
  const { id } = use(params);
  const searchParams = useSearchParams();
  const scope = parseScope(searchParams.get("scope"));
  const loggedIn = useClientSession();
  const gateReason = scope === "transit" ? "transit" : "cart";
  const { requireAuth } = useRequireAuth(gateReason);

  const useInitialProduct = scope === "in_stock" ? initialProduct : undefined;
  const useInitialVariants = scope === "in_stock" ? initialVariants : undefined;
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
  const [qty, setQty] = useState(25);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("desc");

  const addLine = useCartStore((s) => s.addLine);
  const setLineQuantity = useCartStore((s) => s.setLineQuantity);
  const updateLineMeta = useCartStore((s) => s.updateLineMeta);
  const cartLines = useCartStore((s) => s.lines);

  const catalogBackHref = scope === "transit" ? "/transit" : "/catalog";

  useEffect(() => {
    if (!loggedIn && scope === "transit") {
      router.replace(authRequiredUrl(`/catalog/${id}?scope=transit`, "transit"));
    }
  }, [loggedIn, scope, id, router]);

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

  const packQty = productPackQuantity(
    selectedVariant
      ? { pack_quantity: selectedVariant.pack_quantity }
      : product,
  );

  useEffect(() => {
    setQty(packQty);
  }, [selectedVariant?.link_id, packQty]);

  const linkId = selectedVariant?.link_id ?? product?.link_id ?? "";
  const cartLine = cartLines.find((l) => l.linkId === linkId);
  const stock = selectedVariant?.stock_quantity ?? product?.stock_quantity ?? 0;
  const stockCap = packingStockCap(scope, stock);
  const price = selectedVariant?.price_rub ?? product?.price_rub ?? 0;
  const canAdd = scope === "transit" || stock > 0;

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

  if (isLoading) {
    return (
      <div className="px-3 py-6 md:px-4">
        <LoadingState
          title="Открываем карточку товара"
          context="product"
          className="max-w-none border-0 bg-transparent py-8"
        />
      </div>
    );
  }

  if (isError) {
    if (isProductNotFound(error)) {
      return <ProductNotFound />;
    }
    return (
      <div className="px-3 py-4 md:px-4">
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
    );
  }

  if (!product) {
    return <ProductNotFound />;
  }

  const pdpSubtitle = productPdpSubtitle(product);
  const inCartQty = cartLine?.quantity ?? 0;
  const atMax = isAtMaxPackQuantity(qty, packQty, stockCap);
  const descriptionText =
    product.description?.trim() ||
    `${product.name} — оптовая поставка SVA Flora Group.`;

  function handleAdd() {
    if (!product || !canAdd || !linkId) {
      return;
    }
    if (!requireAuth(`/catalog/${id}?scope=${scope}`, gateReason)) {
      return;
    }
    const variant = selectedVariant;
    const suffix =
      variant?.growth_cm != null
        ? ` · ${variant.growth_cm} см`
        : variant?.size
          ? ` · ${variant.size}`
          : variant?.weight_g != null
            ? ` · ${variant.weight_g} г`
            : "";
    const name = `${product.name}${suffix}`;
    const line = {
      linkId,
      productId: product.id,
      productName: name,
      imageUrl: product.image_url,
      stockQuantity: stock,
      quantity: qty,
      packQuantity: packQty,
      priceRub: price,
      isPreorder: scope === "transit",
    };
    const totalQty = clampOrderQuantity(inCartQty + qty, {
      packQuantity: packQty,
      stockQuantity: stock,
      isPreorder: scope === "transit",
    });
    if (totalQty <= 0) {
      return;
    }
    if (cartLine) {
      setLineQuantity(linkId, totalQty);
      updateLineMeta(linkId, {
        productId: product.id,
        imageUrl: product.image_url,
        stockQuantity: stock,
        isPreorder: scope === "transit",
      });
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
    <div className="px-3 py-3 md:px-4 lg:py-4">
      <nav className="mb-3" aria-label="Хлебные крошки">
        <Link
          href={catalogBackHref}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {scope === "transit" ? "Каталог в пути" : "Каталог в наличии"}
        </Link>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(300px,0.95fr)] lg:items-start">
        <ProductGallery
          product={product}
          scope={scope}
          className="lg:sticky lg:top-[4.5rem]"
        />

        <div className="flex min-w-0 flex-col gap-4">
          <section className="rounded-[var(--radius-lg)] border border-border p-4">
            <div className="relative mb-2 lg:hidden">
              <ProductPromoBadges product={product} />
            </div>
            <h1
              className="text-xl font-normal leading-tight sm:text-2xl"
              style={{ fontFamily: "var(--font-accent)" }}
            >
              {product.name}
            </h1>
            {pdpSubtitle ? (
              <p className="mt-1 text-sm text-muted-foreground">{pdpSubtitle}</p>
            ) : null}
            <p className="mt-2 text-lg font-semibold">{formatPriceRub(price)}</p>
            <p className="mt-1 text-sm font-medium text-foreground" role="status">
              {formatStockCount(stock)}
            </p>

            <div className="mt-4">
              <VariantPicker
                variants={variants ?? []}
                selectedLinkId={selectedVariant?.link_id ?? null}
                onSelect={(v) => setSelectedVariant(v)}
                categoryId={product.category_id}
                disabled={!canAdd && !variantsLoading}
                loading={variantsLoading}
              />
            </div>

            {!canAdd && !variantsLoading ? (
              <p className="mt-2 text-sm text-[var(--accent-pink)]">
                Недоступно для заказа в выбранной характеристике.
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-[10px] border border-muted-foreground/60 bg-surface p-1">
                <button
                  type="button"
                  className="min-w-9 rounded-lg border border-muted-foreground/60 px-2 py-1 text-sm"
                  aria-label="Убрать одну упаковку"
                  disabled={!canAdd}
                  onClick={() => changeByPack(-1)}
                >
                  −
                </button>
                <span
                  className="min-w-10 text-center text-sm tabular-nums"
                  title={packagingHint(packQty)}
                >
                  {qty}
                </span>
                <button
                  type="button"
                  className="min-w-9 rounded-lg border border-muted-foreground/60 px-2 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Добавить одну упаковку"
                  disabled={!canAdd || atMax}
                  onClick={() => changeByPack(1)}
                >
                  +
                </button>
              </div>
              <Button
                type="button"
                disabled={!canAdd || variantsLoading}
                onClick={handleAdd}
                data-testid="pdp-add-to-cart"
              >
                {inCartQty > 0
                  ? `В корзине: ${inCartQty}`
                  : loggedIn
                    ? "В корзину"
                    : "Войти для заказа"}
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
              <Link
                href={similarCategoryHref}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Похожие в категории
              </Link>
              {product.color_name ? (
                <Link
                  href={similarColorHref}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Та же гамма
                </Link>
              ) : null}
            </div>
          </section>

          <section className="rounded-[var(--radius-lg)] border border-border">
            <div
              className="flex gap-1 border-b border-border px-2"
              role="tablist"
            >
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={cn(
                    "shrink-0 border-b-2 px-3 py-2.5 text-sm",
                    tab === t.id
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground",
                  )}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="p-4 text-sm text-muted-foreground">
              {tab === "desc" ? <p>{descriptionText}</p> : null}
              {tab === "delivery" ? (
                <p>
                  Доставка в выбранный интервал при оформлении заказа. Адрес и дату
                  указываете на шаге оформления.
                </p>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
