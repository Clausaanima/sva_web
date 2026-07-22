"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { CatalogPagination } from "@/components/features/catalog/catalog-pagination";
import { CatalogSkeleton } from "@/components/features/catalog/catalog-skeleton";
import { CatalogVirtualGrid } from "@/components/features/catalog/catalog-virtual-grid";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { InlineBusy } from "@/components/feedback/inline-busy";
import { CatalogToolbar } from "@/components/features/catalog/catalog-toolbar";
import { FilterPanel } from "@/components/features/catalog/filter-panel";
import { FiltersMobileSheet } from "@/components/features/catalog/filters-mobile-sheet";
import { ProductCard } from "@/components/features/catalog/product-card";
import { TransitNeedByBar } from "@/components/features/catalog/transit-need-by-bar";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import { CATALOG_SCOPE_LABELS } from "@/lib/catalog/catalog-scope";
import type { CatalogViewMode } from "@/lib/catalog/catalog-view-mode";
import { formatArrivalLong } from "@/lib/catalog/arrival-date";
import {
  CATALOG_GRID_FETCH_LIMIT,
  catalogPageCount,
  catalogPageSize,
} from "@/lib/catalog/pagination";
import { countActiveFilters } from "@/lib/catalog/filters";
import type { CatalogFilterOptions } from "@/lib/catalog/filter-options";
import type { CatalogListResult } from "@/lib/catalog/normalize";
import { recoveryErrorProps } from "@/lib/feedback/query-recovery";
import {
  catalogErrorMessage,
  useCatalogFilterOptions,
  useCatalogProducts,
} from "@/lib/catalog/queries";
import { useCatalogFilters } from "@/lib/catalog/use-catalog-filters";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CatalogViewProps = {
  scope: CatalogScope;
  initialFilterOptions?: CatalogFilterOptions;
  initialList?: CatalogListResult;
};

function useDefaultSsrList(
  scope: CatalogScope,
  filters: ReturnType<typeof useCatalogFilters>["filters"],
  page: number,
  pageSize: number,
  initialList?: CatalogListResult,
): CatalogListResult | undefined {
  if (scope === "transit" || !initialList) {
    return undefined;
  }
  if (page !== 1 || pageSize !== CATALOG_GRID_FETCH_LIMIT) {
    return undefined;
  }
  if (countActiveFilters(filters) > 0 || filters.q || filters.sort !== "name_asc") {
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<CatalogViewMode>("grid");
  const sort = filters.sort;

  const apiPage = page;
  const apiPageSize = catalogPageSize(viewMode);
  const pageSize = apiPageSize;

  const {
    data: filterOptions,
    isLoading: filterOptionsLoading,
    isError: filterOptionsError,
    error: filterOptionsErr,
    refetch: refetchFilterOptions,
  } = useCatalogFilterOptions(scope, initialFilterOptions);
  const filterOptionsReady = Boolean(filterOptions?.categories.length);
  const filtersEmptyMessage =
    !filterOptionsLoading &&
    !filterOptionsError &&
    filterOptions &&
    filterOptions.categories.length === 0
      ? scope === "transit"
        ? "Сейчас нет товаров в пути — фильтры появятся, когда ассортимент обновится."
        : "Сейчас нет товаров в наличии — фильтры появятся, когда ассортимент обновится."
      : null;
  const activeCount = countActiveFilters(filters, filterOptions);

  const ssrList = useDefaultSsrList(scope, filters, apiPage, apiPageSize, initialList);
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
    isPlaceholderData,
  } = useCatalogProducts(filters, scope, { page: apiPage, pageSize: apiPageSize }, ssrList);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const hasListData = items.length > 0 || total > 0;

  const pageCount = catalogPageCount(total, catalogPageSize(viewMode));
  const resultsRef = useRef<HTMLDivElement>(null);

  const showInitialSkeleton =
    (isPending || (isFetching && !isPlaceholderData)) && items.length === 0;
  const showPageBusy = isFetching && isPlaceholderData && hasListData;
  const showReloadOverlay = isFetching && !isPlaceholderData && hasListData;

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setPage(nextPage);
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ block: "start" });
      });
    },
    [setPage],
  );

  const handleSearchCommit = useCallback(
    (value: string) => {
      patchFilters({ q: value || null });
    },
    [patchFilters],
  );

  useEffect(() => {
    if (isFetching || isPlaceholderData || total <= 0) {
      return;
    }
    const listPageCount = catalogPageCount(total, catalogPageSize(viewMode));
    if (page > listPageCount) {
      setPage(listPageCount);
    }
  }, [page, viewMode, setPage, total, isFetching, isPlaceholderData]);

  const title = CATALOG_SCOPE_LABELS[scope];

  return (
  <div
    className={cn(
      "catalog-etalon cat-v-flat cat-cards-c7",
      viewMode === "grid" && "cat-view-grid",
      viewMode === "list" && "cat-view-list",
      viewMode === "text" && "cat-view-text",
    )}
  >
    <div className="proto-frame">
      <div className="cat-layout">
        <p className="cat-col-heading cat-col-heading--filters hidden lg:block">
          Фильтры
        </p>

        <aside
          className="cat-filters cat-filters--flat hidden lg:block"
          aria-label="Фильтры"
          data-filters
        >
          <FilterPanel
            filters={filters}
            options={filterOptions}
            optionsLoading={filterOptionsLoading}
            optionsError={
              filterOptionsError && !filterOptionsReady
                ? catalogErrorMessage(filterOptionsErr)
                : null
            }
            emptyCatalogMessage={filtersEmptyMessage}
            onRetryOptions={() => refetchFilterOptions()}
            onPatch={patchFilters}
            onReset={resetFilters}
          />
        </aside>

        <main className="cat-main">
          <CatalogToolbar
            title={title}
            scope={scope}
            viewMode={viewMode}
            onViewModeChange={(m) => {
              setViewMode(m);
              if (m !== "list" && m !== "text") {
                setPage(1);
              }
            }}
            sort={sort}
            onSortChange={(next) => patchFilters({ sort: next })}
            committedSearchQuery={filters.q ?? ""}
            onSearchCommit={handleSearchCommit}
            activeFilterCount={activeCount}
            onOpenFilters={() => setMobileFiltersOpen(true)}
          />

          <div className="cat-main-body">
          {scope === "transit" ? (
            <TransitNeedByBar
              waves={filterOptions?.arrivalWaves ?? []}
              neededDate={filters.neededDate}
              onChange={(date) => patchFilters({ neededDate: date })}
            />
          ) : null}

          {showPageBusy ? (
            <InlineBusy className="mb-2" label="Загружаем страницу…" />
          ) : null}

          {showReloadOverlay ? (
            <InlineBusy
              className="mb-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm"
              label="Обновляем список…"
            />
          ) : null}

          {showInitialSkeleton ? (
            <CatalogSkeleton
              count={Math.min(pageSize, 12)}
              mode="grid"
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
                filters.neededDate
                  ? `К ${formatArrivalLong(filters.neededDate)} пока нет поставок в пути. Выберите более позднюю дату или сбросьте фильтр.`
                  : filters.q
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

          {!showInitialSkeleton && !isError && items.length > 0 ? (
            <div
              className={cn(
                "cat-results",
                showReloadOverlay && "pointer-events-none opacity-50",
              )}
              ref={resultsRef}
              data-results
              aria-busy={showReloadOverlay || showPageBusy}
            >
              {viewMode === "grid" ? (
                <CatalogVirtualGrid
                  key={`${scope}-${sort}-${apiPage}-${filters.neededDate ?? "all"}`}
                  products={items}
                  scope={scope}
                  neededDate={filters.neededDate}
                />
              ) : (
                <div
                  className="cat-grid"
                  data-grid
                  data-testid={viewMode === "list" ? "catalog-list" : "catalog-text"}
                >
                  {items.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      scope={scope}
                      viewMode={viewMode}
                      neededDate={filters.neededDate}
                      priorityPhoto={viewMode === "list" && index < 8}
                    />
                  ))}
                </div>
              )}

              {pageCount > 1 ? (
                <div className="cat-pagination mt-3">
                  <CatalogPagination
                    page={page}
                    pageSize={pageSize}
                    total={total}
                    onPageChange={handlePageChange}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
          </div>
        </main>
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
        emptyCatalogMessage={filtersEmptyMessage}
        onRetryOptions={() => refetchFilterOptions()}
        onPatch={patchFilters}
        onReset={resetFilters}
      />
    </div>
  </div>
  );
}
