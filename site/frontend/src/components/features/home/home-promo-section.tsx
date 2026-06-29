"use client";

import Link from "next/link";

import { CatalogSkeleton } from "@/components/features/catalog/catalog-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { ProductCard } from "@/components/features/catalog/product-card";
import {
  catalogErrorMessage,
  useCatalogProducts,
} from "@/lib/catalog/queries";
import {
  emptyCatalogFilters,
  type CatalogFiltersState,
} from "@/lib/catalog/filters";
const PROMO_PAGE_SIZE = 4;

type PromoBlockProps = {
  title: string;
  subtitle: string;
  filters: CatalogFiltersState;
  catalogHref: string;
  testId: string;
};

function PromoBlock({
  title,
  subtitle,
  filters,
  catalogHref,
  testId,
}: PromoBlockProps) {
  const { data, isLoading, isError, error, refetch } = useCatalogProducts(
    filters,
    "in_stock",
    { page: 1, pageSize: PROMO_PAGE_SIZE },
  );
  const items = data?.items ?? [];

  return (
    <div data-testid={testId}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-base font-medium">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <Link
          href={catalogHref}
          className="text-sm text-foreground underline hover:text-muted-foreground"
        >
          Весь каталог
        </Link>
      </div>

      {isLoading ? (
        <CatalogSkeleton count={PROMO_PAGE_SIZE} mode="grid" />
      ) : isError ? (
        <ErrorState
          title="Подборка недоступна"
          message={catalogErrorMessage(error)}
          onRetry={() => refetch()}
          compact
        />
      ) : items.length === 0 ? (
        <p className="home-body rounded-[var(--radius-lg)] border border-dashed border-muted-foreground/50 px-4 py-6 text-center text-sm text-muted-foreground">
          Скоро здесь появятся позиции — каталог уже обновляется.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard key={product.link_id} product={product} layout="grid" />
          ))}
        </div>
      )}
    </div>
  );
}

export function HomePromoSection() {
  const newFilters = { ...emptyCatalogFilters(), isNew: true };
  const hitFilters = { ...emptyCatalogFilters(), isHit: true };

  return (
    <section
      className="space-y-6 sm:space-y-8"
      aria-labelledby="home-promo-title"
      data-testid="home-promo"
    >
      <h2 id="home-promo-title" className="sr-only">
        Подборки каталога
      </h2>
      <PromoBlock
        title="Новинки"
        subtitle="Недавно добавленные позиции на складе"
        filters={newFilters}
        catalogHref="/catalog?new=1"
        testId="home-promo-new"
      />
      <PromoBlock
        title="Популярное"
        subtitle="Популярные позиции среди оптовых клиентов"
        filters={hitFilters}
        catalogHref="/catalog?hit=1"
        testId="home-promo-hit"
      />
    </section>
  );
}
