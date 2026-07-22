import type { Metadata } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { CatalogView } from "@/components/features/catalog/catalog-view";
import { prefetchCatalogPage } from "@/lib/catalog/server-prefetch";
import { makeQueryClient } from "@/lib/query/make-query-client";

export const metadata: Metadata = {
  title: "Каталог",
  description: "Оптовый каталог срезанных цветов SVA Flora: розы, хризантемы, лилии и другие культуры.",
  openGraph: {
    title: "Каталог SVA Flora — срезанные цветы оптом",
    description: "Оптовый каталог срезанных цветов с фото, ценами и наличием.",
    url: "/catalog",
  },
  robots: { index: false },
};

export default async function CatalogPage() {
  const queryClient = makeQueryClient();
  const { filterOptions, list } = await prefetchCatalogPage(queryClient, "in_stock");

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CatalogView
          scope="in_stock"
          initialFilterOptions={filterOptions}
          initialList={list}
        />
      </HydrationBoundary>
  );
}
