"use client";

import Link from "next/link";
import { LayoutGrid, LayoutList, Rows3, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import { CATALOG_SORT_OPTIONS, type CatalogSortKey } from "@/lib/catalog/catalog-sort";
import {
  CATALOG_VIEW_MODES,
  type CatalogViewMode,
} from "@/lib/catalog/catalog-view-mode";
import { cn } from "@/lib/utils";

const viewIcons: Record<CatalogViewMode, typeof LayoutGrid> = {
  grid: LayoutGrid,
  list: LayoutList,
  album: Rows3,
};

const searchInputClass =
  "w-full min-h-9 rounded-lg border border-muted-foreground/60 bg-background pl-9 pr-9 py-1.5 text-sm outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

type CatalogToolbarProps = {
  title: string;
  scope: CatalogScope;
  viewMode: CatalogViewMode;
  onViewModeChange: (mode: CatalogViewMode) => void;
  sort: CatalogSortKey;
  onSortChange: (sort: CatalogSortKey) => void;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  activeFilterCount?: number;
  onOpenFilters?: () => void;
};

export function CatalogToolbar({
  title,
  scope,
  viewMode,
  onViewModeChange,
  sort,
  onSortChange,
  searchQuery,
  onSearchQueryChange,
  activeFilterCount = 0,
  onOpenFilters,
}: CatalogToolbarProps) {
  return (
    <header className="results-toolbar mb-3 flex flex-col gap-2.5 rounded-[var(--radius-lg)] border border-border px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <h1
          className="m-0 text-xl font-normal sm:text-2xl"
          style={{ fontFamily: "var(--font-accent)" }}
        >
          {title}
        </h1>
        <nav
          className="flex rounded-full border border-muted-foreground/60 p-0.5 text-xs"
          aria-label="Раздел каталога"
        >
          <Link
            href="/catalog"
            className={cn(
              "rounded-full px-2.5 py-1 transition-colors",
              scope === "in_stock"
                ? "bg-surface text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            В наличии
          </Link>
          <Link
            href="/transit"
            className={cn(
              "rounded-full px-2.5 py-1 transition-colors",
              scope === "transit"
                ? "bg-surface text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            В пути
          </Link>
        </nav>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onOpenFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={onOpenFilters}
            data-testid="catalog-filters-open"
          >
            Фильтры{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </Button>
        ) : null}

        <label className="sr-only" htmlFor="catalog-sort">
          Сортировка
        </label>
        <select
          id="catalog-sort"
          className="min-h-8 rounded-lg border border-muted-foreground/60 bg-background px-2 text-xs"
          value={sort}
          onChange={(e) => onSortChange(e.target.value as CatalogSortKey)}
          aria-label="Сортировка"
        >
          {CATALOG_SORT_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>

        <div
          className="flex rounded-lg border border-muted-foreground/60 p-0.5"
          role="group"
          aria-label="Вид каталога"
        >
          {CATALOG_VIEW_MODES.map((mode) => {
            const Icon = viewIcons[mode.id];
            return (
              <button
                key={mode.id}
                type="button"
                title={mode.label}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-md transition-colors",
                  viewMode === mode.id
                    ? "bg-surface text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
                aria-pressed={viewMode === mode.id}
                onClick={() => onViewModeChange(mode.id)}
              >
                <Icon className="size-4" aria-hidden />
                <span className="sr-only">{mode.label}</span>
              </button>
            );
          })}
        </div>

      </div>
      </div>

      <div className="relative w-full min-w-0 max-w-xl">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <label className="sr-only" htmlFor="catalog-search">
          Поиск по наименованию
        </label>
        <input
          id="catalog-search"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          className={searchInputClass}
          placeholder="Наименование сорта, например Эустома или Rose"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          data-testid="catalog-search-input"
        />
        {searchQuery ? (
          <button
            type="button"
            className="absolute right-1.5 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Очистить поиск"
            onClick={() => onSearchQueryChange("")}
            data-testid="catalog-search-clear"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>
    </header>
  );
}
