"use client";

import { useMemo } from "react";

import { CatalogProductStrip } from "@/components/features/catalog/catalog-product-strip";
import { emptyCatalogFilters } from "@/lib/catalog/filters";

export function HomePromoSection() {
  const newFilters = useMemo(
    () => ({ ...emptyCatalogFilters(), isNew: true }),
    [],
  );

  return (
    <section
      className="space-y-6 sm:space-y-8"
      aria-labelledby="home-promo-title"
      data-testid="home-promo"
    >
      <h2 id="home-promo-title" className="sr-only">
        Новинки каталога
      </h2>
      <CatalogProductStrip
        title="Новинки"
        subtitle="Недавно добавленные позиции на складе"
        filters={newFilters}
        catalogHref="/catalog?new=1"
        linkLabel="Весь каталог"
        testId="home-promo-new"
        emptyMessage="Скоро здесь появятся позиции — каталог уже обновляется."
      />
    </section>
  );
}
