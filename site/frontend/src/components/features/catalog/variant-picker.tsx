"use client";

import { useMemo } from "react";

import type { ProductVariant } from "@/lib/catalog/types";
import {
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
};

function variantLabel(v: ProductVariant, mode: CategoryVariantMode): string {
  if (mode === "size" && v.size) {
    return v.size;
  }
  if (mode === "growth_weight") {
    const parts: string[] = [];
    if (v.growth_cm != null) {
      parts.push(`${v.growth_cm} см`);
    }
    if (v.weight_g != null) {
      parts.push(`${v.weight_g} г`);
    }
    return parts.length ? parts.join(" · ") : "—";
  }
  if (v.growth_cm != null) {
    return `${v.growth_cm} см`;
  }
  if (v.size) {
    return v.size;
  }
  if (v.weight_g != null) {
    return `${v.weight_g} г`;
  }
  return "Стандарт";
}

export function VariantPicker({
  variants,
  selectedLinkId,
  onSelect,
  categoryId,
  disabled,
  loading,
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
        <div className="h-4 w-32 sva-state-shimmer rounded" />
        <div className="flex gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-9 w-20 sva-state-shimmer rounded-full" />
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

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-2 text-sm font-medium text-foreground">
        {legend}
        <span className="text-[var(--accent-pink)]"> *</span>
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
