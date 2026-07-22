"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import { CATALOG_SORT_OPTIONS, type CatalogSortKey } from "@/lib/catalog/catalog-sort";
import {
  CATALOG_VIEW_MODES,
  type CatalogViewMode,
} from "@/lib/catalog/catalog-view-mode";
import { cn } from "@/lib/utils";

import { CatalogSearchInput } from "./catalog-search-input";

type CatalogToolbarProps = {
  title: string;
  scope: CatalogScope;
  viewMode: CatalogViewMode;
  onViewModeChange: (mode: CatalogViewMode) => void;
  sort: CatalogSortKey;
  onSortChange: (sort: CatalogSortKey) => void;
  committedSearchQuery: string;
  onSearchCommit: (value: string) => void;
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
  committedSearchQuery,
  onSearchCommit,
  activeFilterCount = 0,
  onOpenFilters,
}: CatalogToolbarProps) {
  return (
    <div className="cat-toolbar">
      <h2 className="cat-toolbar-title lg:hidden">{title}</h2>
      <div className="cat-scope" data-scope>
        <Link href="/catalog" className={cn(scope === "in_stock" && "on")}>
          В наличии
        </Link>
        <Link href="/transit" className={cn(scope === "transit" && "on")}>
          В пути
        </Link>
      </div>
      <CatalogSearchInput
        committedQuery={committedSearchQuery}
        onCommit={onSearchCommit}
      />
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
      <select
        id="catalog-sort"
        className="cat-sort"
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
      <div className="cat-view-toggle" data-view-toggle>
        {CATALOG_VIEW_MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            className={cn(viewMode === mode.id && "on")}
            data-view={mode.id}
            aria-pressed={viewMode === mode.id}
            onClick={() => onViewModeChange(mode.id)}
          >
            {mode.label}
          </button>
        ))}
      </div>
    </div>
  );
}
