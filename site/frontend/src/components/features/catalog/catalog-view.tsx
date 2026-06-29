"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CatalogPagination } from "@/components/features/catalog/catalog-pagination";
import { CatalogSkeleton } from "@/components/features/catalog/catalog-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { InlineBusy } from "@/components/feedback/inline-busy";
import { CatalogToolbar } from "@/components/features/catalog/catalog-toolbar";
import { FilterPanel } from "@/components/features/catalog/filter-panel";
import { FiltersMobileSheet } from "@/components/features/catalog/filters-mobile-sheet";
import { CatalogAlbumView } from "@/components/features/catalog/catalog-album-view";
import { ProductCard } from "@/components/features/catalog/product-card";
import { ProductListRow } from "@/components/features/catalog/product-list-row";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import { CATALOG_SCOPE_LABELS } from "@/lib/catalog/catalog-scope";
import {
  sortCatalogProducts,
  type CatalogSortKey,
} from "@/lib/catalog/catalog-sort";
import type { CatalogViewMode } from "@/lib/catalog/catalog-view-mode";
import { catalogPageCount, catalogPageSize } from "@/lib/catalog/pagination";
import { countActiveFilters } from "@/lib/catalog/filters";
import type { CatalogFilterOptions } from "@/lib/catalog/filter-options";
import type { CatalogListResult } from "@/lib/catalog/normalize";
import { CATALOG_GRID_FETCH_LIMIT } from "@/lib/catalog/pagination";
import { recoveryErrorProps } from "@/lib/feedback/query-recovery";
import {
  catalogErrorMessage,
  useCatalogFilterOptions,
  useCatalogProducts,
} from "@/lib/catalog/queries";
import { CATALOG_SEARCH_DEBOUNCE_MS } from "@/lib/catalog/search-debounce";
import { useCatalogFilters } from "@/lib/catalog/use-catalog-filters";
import { Button } from "@/components/ui/button";

type CatalogViewProps = {
  scope: CatalogScope;
  initialFilterOptions?: CatalogFilterOptions;
  initialList?: CatalogListResult;
};

function useDefaultSsrList(
  filters: ReturnType<typeof useCatalogFilters>["filters"],
  page: number,
  pageSize: number,
  initialList?: CatalogListResult,
): CatalogListResult | undefined {
  if (!initialList) {
    return undefined;
  }
  if (page !== 1 || pageSize !== CATALOG_GRID_FETCH_LIMIT) {
    return undefined;
  }
  if (countActiveFilters(filters) > 0 || filters.q) {
    return undefined;
  }
  return initialList;
}

export function CatalogView({
  scope,
  initialFilterOptions,
  initialList,
}: CatalogViewProps) {
  const { filters, page, patchFilters, resetFilters, setPage } = useCatalogFilters();
  const [searchDraft, setSearchDraft] = useState(() => filters.q ?? "");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<CatalogViewMode>("grid");
  const [sort, setSort] = useState<CatalogSortKey>("stock_desc");

  const pageSize = catalogPageSize(viewMode);
  const {
    data: filterOptions,
    isLoading: filterOptionsLoading,
    isError: filterOptionsError,
    error: filterOptionsErr,
    refetch: refetchFilterOptions,
  } = useCatalogFilterOptions(scope, initialFilterOptions);
  const filterOptionsReady = Boolean(filterOptions?.categories.length);
  const activeCount = countActiveFilters(filters, filterOptions);

  const ssrList = useDefaultSsrList(filters, page, pageSize, initialList);
  const { data, isLoading, isError, error, refetch, isFetching, isPlaceholderData } =
    useCatalogProducts(filters, scope, { page, pageSize }, ssrList);

  const sorted = useMemo(
    () => sortCatalogProducts(data?.items ?? [], sort),
    [data?.items, sort],
  );
  const total = data?.total ?? 0;
  const hasListData = sorted.length > 0 || total > 0;

  const pageCount = catalogPageCount(total, pageSize);
  const gridViewportRef = useRef<HTMLDivElement>(null);
  const showInitialSkeleton = isLoading && !hasListData;
  const showPageBusy = (isFetching || isPlaceholderData) && hasListData;

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setPage(nextPage);
      if (viewMode === "grid") {
        requestAnimationFrame(() => {
          gridViewportRef.current?.scrollTo({ top: 0 });
        });
      }
    },
    [setPage, viewMode],
  );

  useEffect(() => {
    setSearchDraft(filters.q ?? "");
  }, [filters.q]);

  useEffect(() => {
    const trimmed = searchDraft.trim();
    const committed = filters.q ?? "";
    if (trimmed === committed) {
      return;
    }
    const timer = window.setTimeout(() => {
      patchFilters({ q: trimmed || null });
    }, CATALOG_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchDraft, filters.q, patchFilters]);

  useEffect(() => {
    if (isFetching || isPlaceholderData || total <= 0) {
      return;
    }
    if (page > pageCount) {
      setPage(pageCount);
    }
  }, [page, pageCount, setPage, total, isFetching, isPlaceholderData]);

  const title = CATALOG_SCOPE_LABELS[scope];

  return (
    <>
      <div className="catalog-layout lg:grid lg:grid-cols-[minmax(0,30%)_minmax(0,1fr)] lg:items-start lg:gap-4">
        <aside
          className="filter-panel sva-scrollbar sva-scrollbar--catalog mb-4 hidden rounded-[var(--radius-lg)] border border-border bg-background p-3 lg:sticky lg:top-[4.5rem] lg:block lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto"
          aria-label="Фильтры"
        >
          <h2
            className="mb-3 text-lg font-normal"
            style={{ fontFamily: "var(--font-accent)" }}
          >
            Фильтры
          </h2>
          <FilterPanel
            filters={filters}
            options={filterOptions}
            optionsLoading={filterOptionsLoading}
            optionsError={
              filterOptionsError && !filterOptionsReady
                ? catalogErrorMessage(filterOptionsErr)
                : null
            }
            onRetryOptions={() => refetchFilterOptions()}
            onPatch={patchFilters}
            onReset={resetFilters}
          />
        </aside>

        <section className="catalog-results min-w-0">
          <CatalogToolbar
            title={title}
            scope={scope}
            viewMode={viewMode}
            onViewModeChange={(m) => {
              setViewMode(m);
              setPage(1);
            }}
            sort={sort}
            onSortChange={setSort}
            searchQuery={searchDraft}
            onSearchQueryChange={setSearchDraft}
            activeFilterCount={activeCount}
            onOpenFilters={() => setMobileFiltersOpen(true)}
          />

          {showPageBusy ? <InlineBusy className="mb-2" /> : null}

          {showInitialSkeleton ? (
            <CatalogSkeleton
              count={pageSize}
              mode={viewMode === "album" ? "album" : "grid"}
            />
          ) : null}

          {isError ? (
            <ErrorState
              {...recoveryErrorProps("catalog", error, () => refetch())}
              className="max-w-none"
            />
          ) : null}

          {!showInitialSkeleton && !isError && total === 0 && !isPlaceholderData ? (
            <EmptyState
              title="Ничего не нашли"
              description={
                filters.q
                  ? `По запросу «${filters.q}» позиций нет. Проверьте написание (ё/е, дефис, латиница) или смягчите фильтры.`
                  : "Попробуйте смягчить фильтры или переключиться между «В наличии» и «В пути» — ассортимент там разный."
              }
              action={
                <Button type="button" variant="outline" onClick={resetFilters}>
                  Сбросить фильтры
                </Button>
              }
              className="max-w-none border-dashed"
              data-testid="catalog-empty"
            />
          ) : null}

          {!showInitialSkeleton && !isError && sorted.length > 0 ? (
            <>
              {viewMode === "grid" ? (
                <div
                  ref={gridViewportRef}
                  className="catalog-grid-viewport sva-scrollbar sva-scrollbar--catalog w-full max-w-full"
                  data-testid="catalog-grid"
                >
                  {sorted.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      scope={scope}
                      layout="grid"
                    />
                  ))}
                </div>
              ) : null}

              {viewMode === "grid" && pageCount > 1 ? (
                <CatalogPagination
                  page={page}
                  pageSize={pageSize}
                  total={total}
                  onPageChange={handlePageChange}
                />
              ) : null}

              {viewMode === "list" ? (
                <ul className="space-y-2" data-testid="catalog-list">
                  {sorted.map((product) => (
                    <li key={product.id}>
                      <ProductListRow product={product} scope={scope} />
                    </li>
                  ))}
                </ul>
              ) : null}

              {viewMode === "album" ? (
                <CatalogAlbumView
                  products={sorted}
                  scope={scope}
                  page={page}
                  total={total}
                  onPageChange={handlePageChange}
                  isLoading={showPageBusy}
                />
              ) : null}

              {viewMode === "list" ? (
                <CatalogPagination
                  page={page}
                  pageSize={pageSize}
                  total={total}
                  onPageChange={handlePageChange}
                />
              ) : null}
            </>
          ) : null}
        </section>
      </div>

      <FiltersMobileSheet
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        filters={filters}
        options={filterOptions}
        optionsLoading={filterOptionsLoading}
        optionsError={
          filterOptionsError && !filterOptionsReady
            ? catalogErrorMessage(filterOptionsErr)
            : null
        }
        onRetryOptions={() => refetchFilterOptions()}
        onPatch={patchFilters}
        onReset={resetFilters}
      />
    </>
  );
}
