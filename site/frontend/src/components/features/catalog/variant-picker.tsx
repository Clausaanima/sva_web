"use client";

import { useMemo } from "react";

import type { ProductVariant } from "@/lib/catalog/types";
import {
  catalogVariantLabel,
  categoryVariantMode,
  variantPickerTitle,
  type CategoryVariantMode,
} from "@/lib/catalog/variant-display";
import { cn } from "@/lib/utils";

type VariantPickerProps = {
  variants: ProductVariant[];
  selectedLinkId: string | null;
  onSelect: (variant: ProductVariant) => void;
  categoryId?: string | null;
  disabled?: boolean;
  loading?: boolean;
  /** bea — подчёркивание как в эталоне PDP */
  variant?: "default" | "bea";
};

function variantLabel(v: ProductVariant, mode: CategoryVariantMode): string {
  return catalogVariantLabel(v, mode);
}

export function VariantPicker({
  variants,
  selectedLinkId,
  onSelect,
  categoryId,
  disabled,
  loading,
  variant = "default",
}: VariantPickerProps) {
  const hints = useMemo(
    () => ({
      available_growths: [
        ...new Set(
          variants
            .map((v) => v.growth_cm)
            .filter((g): g is number => g != null),
        ),
      ].sort((a, b) => a - b),
      available_sizes: [
        ...new Set(
          variants
            .map((v) => v.size)
            .filter((s): s is string => Boolean(s?.trim())),
        ),
      ],
      available_weights: [
        ...new Set(
          variants
            .map((v) => v.weight_g)
            .filter((w): w is number => w != null),
        ),
      ].sort((a, b) => a - b),
    }),
    [variants],
  );
  const mode = categoryVariantMode(categoryId, hints);
  const legend = variantPickerTitle(mode);

  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true">
        <div className="h-4 w-32 sva-state-shimmer--neutral rounded" />
        <div className="flex gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-9 w-20 sva-state-shimmer--neutral rounded-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!variants.length) {
    return (
      <p className="text-sm text-muted-foreground">Нет доступных характеристик.</p>
    );
  }

  if (variant === "bea") {
    return (
      <div className="bea-field" data-growths>
        <span className="bea-label">{legend}</span>
        <div className="bea-growths">
          {variants.map((v) => {
            const label = variantLabel(v, mode);
            const active = selectedLinkId === v.link_id;
            const out = (v.stock_quantity ?? 0) <= 0 && !v.in_transit;
            return (
              <button
                key={v.link_id}
                type="button"
                disabled={disabled || out}
                onClick={() => onSelect(v)}
                className={cn(
                  active && "on",
                  out && "cursor-not-allowed opacity-40",
                )}
                aria-pressed={active}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-2 text-sm font-medium text-foreground">
        {legend}
        <span className="text-destructive"> *</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {variants.map((v) => {
          const label = variantLabel(v, mode);
          const active = selectedLinkId === v.link_id;
          const out = (v.stock_quantity ?? 0) <= 0 && !v.in_transit;
          return (
            <button
              key={v.link_id}
              type="button"
              disabled={out}
              onClick={() => onSelect(v)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm transition-colors",
                active
                  ? "border-foreground bg-surface text-foreground ring-1 ring-foreground"
                  : "border-muted-foreground/60 text-muted-foreground hover:border-foreground",
                out && "cursor-not-allowed opacity-40",
              )}
              aria-pressed={active}
            >
              {label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
