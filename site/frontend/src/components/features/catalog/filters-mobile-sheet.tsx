"use client";

import { FilterPanel } from "@/components/features/catalog/filter-panel";
import type { CatalogFilterOptions } from "@/lib/catalog/filter-options";
import type { CatalogFiltersState } from "@/lib/catalog/filters";
import { Button } from "@/components/ui/button";

type FiltersMobileSheetProps = {
  open: boolean;
  onClose: () => void;
  filters: CatalogFiltersState;
  options?: CatalogFilterOptions;
  optionsLoading?: boolean;
  optionsError?: string | null;
  emptyCatalogMessage?: string | null;
  onRetryOptions?: () => void;
  onPatch: (patch: Partial<CatalogFiltersState>) => void;
  onReset: () => void;
};

export function FiltersMobileSheet({
  open,
  onClose,
  filters,
  options,
  optionsLoading,
  optionsError,
  emptyCatalogMessage,
  onRetryOptions,
  onPatch,
  onReset,
}: FiltersMobileSheetProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/60 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Фильтры каталога"
    >
      <button
        type="button"
        className="flex-1 cursor-default"
        aria-label="Закрыть"
        onClick={onClose}
      />
      <div className="max-h-[85vh] overflow-y-auto rounded-t-[var(--radius-lg)] border border-border bg-background p-4 shadow-lg">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2
            className="text-lg font-normal"
            style={{ fontFamily: "var(--font-accent)" }}
          >
            Фильтры
          </h2>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Готово
          </Button>
        </div>
        <FilterPanel
          filters={filters}
          options={options}
          optionsLoading={optionsLoading}
          optionsError={optionsError}
          emptyCatalogMessage={emptyCatalogMessage}
          onRetryOptions={onRetryOptions}
          onPatch={onPatch}
          onReset={() => {
            onReset();
            onClose();
          }}
          idPrefix="mobile-filter"
        />
      </div>
    </div>
  );
}
