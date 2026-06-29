"use client";

import { CATALOG_TAGS, colorSwatchStyle } from "@/lib/catalog/filter-config";
import {
  categoryAttributes,
  hasGrowthOptions,
  hasSizeOptions,
  hasWeightOptions,
  type CatalogFilterOptions,
} from "@/lib/catalog/filter-options";
import type { CatalogFiltersState } from "@/lib/catalog/filters";
import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full min-h-9 rounded-xl border border-muted-foreground/60 bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

type FilterPanelProps = {
  filters: CatalogFiltersState;
  options?: CatalogFilterOptions;
  optionsLoading?: boolean;
  optionsError?: string | null;
  onPatch: (patch: Partial<CatalogFiltersState>) => void;
  onReset: () => void;
  onRetryOptions?: () => void;
  idPrefix?: string;
};

export function FilterPanel({
  filters,
  options,
  optionsLoading = false,
  optionsError = null,
  onPatch,
  onReset,
  onRetryOptions,
  idPrefix = "catalog-filter",
}: FilterPanelProps) {
  const attrs = categoryAttributes(options, filters.categoryId);
  const showGrowth = hasGrowthOptions(attrs);
  const showSize = hasSizeOptions(attrs);
  const showWeight = hasWeightOptions(attrs);
  const growthValues = attrs?.growth_cm ?? [];
  const sizeValues = attrs?.sizes ?? [];

  const categories = options?.categories ?? [];
  const colors = options?.colors ?? [];
  const countries = options?.countries ?? [];

  function clearCharacteristicFilters() {
    onPatch({
      growthMin: null,
      growthMax: null,
      size: null,
      weightMin: null,
      weightMax: null,
    });
  }

  function toggleGrowthValue(cm: number) {
    const active = filters.growthMin === cm && filters.growthMax === cm;
    onPatch(
      active
        ? { growthMin: null, growthMax: null }
        : { growthMin: cm, growthMax: cm },
    );
  }

  return (
    <div className="filter-panel-content flex flex-col gap-4 text-sm">
      {optionsLoading ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex gap-0.5" aria-hidden>
            <span className="sva-state-dot size-1 rounded-full bg-[var(--accent-green)]" />
            <span className="sva-state-dot size-1 rounded-full bg-[var(--accent-green)]" />
            <span className="sva-state-dot size-1 rounded-full bg-[var(--accent-magenta)]/50" />
          </span>
          Фильтры подгружаются…
        </p>
      ) : null}
      {optionsError ? (
        <ErrorState
          title="Фильтры"
          message={optionsError}
          onRetry={onRetryOptions}
          compact
        />
      ) : null}

      <section>
        <h3 className="mb-2 text-[13.5px] text-muted-foreground">Категория</h3>
        <div className="chips flex flex-wrap gap-1.5">
          <button
            type="button"
            className={cn(
              "rounded-full border px-2.5 py-1 text-[13px] transition-colors",
              !filters.categoryId
                ? "border-foreground text-foreground"
                : "border-muted-foreground/60 text-muted-foreground hover:border-foreground",
            )}
            onClick={() =>
              onPatch({
                categoryId: null,
                growthMin: null,
                growthMax: null,
                size: null,
                weightMin: null,
                weightMax: null,
              })
            }
          >
            Все
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={cn(
                "rounded-full border px-2.5 py-1 text-[13px] transition-colors",
                filters.categoryId === cat.id
                  ? "border-foreground text-foreground"
                  : "border-muted-foreground/60 text-muted-foreground hover:border-foreground",
              )}
              onClick={() =>
                onPatch({
                  categoryId: filters.categoryId === cat.id ? null : cat.id,
                  growthMin: null,
                  growthMax: null,
                  size: null,
                  weightMin: null,
                  weightMax: null,
                })
              }
            >
              {cat.name}
            </button>
          ))}
        </div>
        {!optionsLoading && categories.length === 0 ? (
          <p className="mt-1 text-xs text-muted-foreground">Нет категорий в каталоге</p>
        ) : null}
      </section>

      {colors.length > 0 ? (
        <section>
          <h3 className="mb-2 text-[13.5px] text-muted-foreground">Гамма</h3>
          <div className="swatches flex flex-wrap gap-2">
            {colors.map((colorName) => {
              const active = filters.colorName === colorName;
              const swatch = colorSwatchStyle(colorName);
              return (
                <button
                  key={colorName}
                  type="button"
                  className={cn(
                    "swatch relative size-6 shrink-0 cursor-pointer rounded-full border border-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                    active &&
                      "active after:absolute after:-inset-0.5 after:rounded-full after:border after:border-foreground",
                    swatch.light && "ring-1 ring-muted-foreground/80",
                  )}
                  style={{ backgroundColor: swatch.hex }}
                  aria-label={colorName}
                  aria-pressed={active}
                  title={colorName}
                  onClick={() =>
                    onPatch({
                      colorName: active ? null : colorName,
                    })
                  }
                />
              );
            })}
          </div>
        </section>
      ) : null}

      <section>
        <h3 className="mb-2 text-[13.5px] text-muted-foreground">Цена, ₽</h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            id={`${idPrefix}-price-min`}
            type="number"
            min={0}
            placeholder="от"
            className={inputClass}
            aria-label="Цена от"
            value={filters.priceMin ?? ""}
            onChange={(e) =>
              onPatch({
                priceMin: e.target.value === "" ? null : Number(e.target.value),
              })
            }
          />
          <input
            id={`${idPrefix}-price-max`}
            type="number"
            min={0}
            placeholder="до"
            className={inputClass}
            aria-label="Цена до"
            value={filters.priceMax ?? ""}
            onChange={(e) =>
              onPatch({
                priceMax: e.target.value === "" ? null : Number(e.target.value),
              })
            }
          />
        </div>
      </section>

      {countries.length > 0 ? (
        <section>
          <h3 className="mb-2 text-[13.5px] text-muted-foreground">Страна</h3>
          <select
            className={inputClass}
            value={filters.country ?? ""}
            onChange={(e) => onPatch({ country: e.target.value || null })}
            aria-label="Страна"
          >
            <option value="">Все страны</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </section>
      ) : null}

      <section>
        <h3 className="mb-2 text-[13.5px] text-muted-foreground">Теги</h3>
        <div className="flex flex-wrap gap-3">
          {CATALOG_TAGS.map((tag) => {
            const checked = tag.key === "hit" ? filters.isHit : filters.isNew;
            return (
              <label
                key={tag.key}
                className="inline-flex cursor-pointer items-center gap-2 text-[13px]"
              >
                <input
                  type="checkbox"
                  className="size-4 rounded border-muted-foreground/60"
                  checked={checked}
                  onChange={(e) =>
                    onPatch(
                      tag.key === "hit"
                        ? { isHit: e.target.checked }
                        : { isNew: e.target.checked },
                    )
                  }
                />
                {tag.label}
              </label>
            );
          })}
        </div>
      </section>

      {filters.categoryId && (showGrowth || showSize || showWeight) ? (
        <p className="text-xs text-muted-foreground">
          Параметры для выбранной категории
          <button
            type="button"
            className="ml-2 underline hover:text-foreground"
            onClick={clearCharacteristicFilters}
          >
            сбросить
          </button>
        </p>
      ) : null}

      {showGrowth ? (
        <section>
          <h3 className="mb-2 text-[13.5px] text-muted-foreground">Рост, см</h3>
          {growthValues.length > 0 && growthValues.length <= 16 ? (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {growthValues.map((cm) => {
                const active =
                  filters.growthMin === cm && filters.growthMax === cm;
                return (
                  <button
                    key={cm}
                    type="button"
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[13px]",
                      active
                        ? "border-foreground text-foreground"
                        : "border-muted-foreground/60 text-muted-foreground",
                    )}
                    onClick={() => toggleGrowthValue(cm)}
                  >
                    {cm}
                  </button>
                );
              })}
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              placeholder="от"
              className={inputClass}
              aria-label="Длина стебля от"
              value={filters.growthMin ?? ""}
              onChange={(e) =>
                onPatch({
                  growthMin:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
            />
            <input
              type="number"
              min={0}
              placeholder="до"
              className={inputClass}
              aria-label="Длина стебля до"
              value={filters.growthMax ?? ""}
              onChange={(e) =>
                onPatch({
                  growthMax:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
            />
          </div>
        </section>
      ) : null}

      {showSize ? (
        <section>
          <h3 className="mb-2 text-[13.5px] text-muted-foreground">Размер</h3>
          <select
            className={inputClass}
            value={filters.size ?? ""}
            aria-label="Размер"
            onChange={(e) => onPatch({ size: e.target.value || null })}
          >
            <option value="">Все</option>
            {sizeValues.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
        </section>
      ) : null}

      {showWeight ? (
        <section>
          <h3 className="mb-2 text-[13.5px] text-muted-foreground">Вес, г</h3>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              placeholder="от"
              className={inputClass}
              aria-label="Вес от"
              value={filters.weightMin ?? ""}
              onChange={(e) =>
                onPatch({
                  weightMin:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
            />
            <input
              type="number"
              min={0}
              placeholder="до"
              className={inputClass}
              aria-label="Вес до"
              value={filters.weightMax ?? ""}
              onChange={(e) =>
                onPatch({
                  weightMax:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
            />
          </div>
        </section>
      ) : null}

      <div className="drawer-actions grid grid-cols-2 gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onReset}>
          Сбросить
        </Button>
      </div>
    </div>
  );
}
