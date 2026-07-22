"use client";

import { useMemo } from "react";

import { CatalogProductStrip } from "@/components/features/catalog/catalog-product-strip";
import { emptyCatalogFilters } from "@/lib/catalog/filters";

export function HomeCategoryChips() {
  const hitFilters = useMemo(
    () => ({ ...emptyCatalogFilters(), isHit: true }),
    [],
  );

  return (
    <section aria-labelledby="home-categories-title" data-testid="home-categories">
      <CatalogProductStrip
        title="Хиты"
        titleId="home-categories-title"
        headingVariant="home"
        filters={hitFilters}
        pageSize={4}
        catalogHref="/catalog?hit=1"
        linkLabel="Все хиты"
        emptyMessage="Популярные позиции появятся в каталоге."
        errorTitle="Хиты"
        priorityFirstN={2}
      />
    </section>
  );
}
