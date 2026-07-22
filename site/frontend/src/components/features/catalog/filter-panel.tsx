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
import { cn } from "@/lib/utils";

const inputClass = "cat-input";
const selectClass = "cat-select";

type FilterPanelProps = {
  filters: CatalogFiltersState;
  options?: CatalogFilterOptions;
  optionsLoading?: boolean;
  optionsError?: string | null;
  emptyCatalogMessage?: string | null;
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
  emptyCatalogMessage = null,
  onPatch,
  onReset,
  onRetryOptions,
  idPrefix = "cat-filter",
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

  function toggleGrowthValue(cm: number) {
    const active = filters.growthMin === cm && filters.growthMax === cm;
    onPatch(
      active
        ? { growthMin: null, growthMax: null }
        : { growthMin: cm, growthMax: cm },
    );
  }

  if (!optionsLoading && !optionsError && emptyCatalogMessage) {
    return (
      <div className="filter-panel-content">
        <p className="rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
          {emptyCatalogMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="filter-panel-content">
      {optionsLoading ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex gap-0.5" aria-hidden>
            <span className="sva-state-dot size-1 rounded-full bg-[var(--muted)]" />
            <span className="sva-state-dot size-1 rounded-full bg-[var(--muted)]" />
            <span className="sva-state-dot size-1 rounded-full bg-foreground/20" />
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

      <section className="cat-filter-block">
        <h3 className="cat-filter-label">Категория</h3>
        <div className="cat-filter-list cat-filter-list--scroll" data-filter-categories>
          <button
            type="button"
            className={cn(
              "cat-filter-opt",
              !filters.categoryId && "on",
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
                "cat-filter-opt",
                filters.categoryId === cat.id && "on",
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
        <section className="cat-filter-block">
          <h3 className="cat-filter-label">Гамма</h3>
          <div className="cat-swatches" data-filter-colors>
            {colors.map((colorName) => {
              const active = filters.colorName === colorName;
              const swatch = colorSwatchStyle(colorName);
              return (
                <button
                  key={colorName}
                  type="button"
                  className={cn("cat-swatch", swatch.light && "light", active && "on")}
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

      <section className="cat-filter-block">
        <h3 className="cat-filter-label">Цена, ₽</h3>
        <div className="cat-price-row">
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
        <section className="cat-filter-block">
          <h3 className="cat-filter-label">Страна</h3>
          <select
            className={selectClass}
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

      <section className="cat-filter-block">
        <h3 className="cat-filter-label">Теги</h3>
        <div className="cat-tags">
          {CATALOG_TAGS.map((tag) => {
            const checked = tag.key === "hit" ? filters.isHit : filters.isNew;
            return (
              <label key={tag.key} className="cat-tag">
                <input
                  type="checkbox"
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

      {showGrowth ? (
        <section className="cat-filter-block">
          <h3 className="cat-filter-label">Ростовка</h3>
          {growthValues.length > 0 && growthValues.length <= 16 ? (
            <div className="cat-filter-pills mb-2">
              {growthValues.map((cm) => {
                const active =
                  filters.growthMin === cm && filters.growthMax === cm;
                return (
                  <button
                    key={cm}
                    type="button"
                    className={cn("cat-filter-pill", active && "on")}
                    onClick={() => toggleGrowthValue(cm)}
                  >
                    {cm} см
                  </button>
                );
              })}
            </div>
          ) : null}
          <div className="cat-price-row">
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
        <section className="cat-filter-block">
          <h3 className="cat-filter-label">Размер</h3>
          <select
            className={selectClass}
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
        <section className="cat-filter-block">
          <h3 className="cat-filter-label">Вес, г</h3>
          <div className="cat-price-row">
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

      <button type="button" className="cat-filter-reset" onClick={onReset}>
        Сбросить фильтры
      </button>
    </div>
  );
}
