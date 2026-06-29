import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { CatalogView } from "@/components/features/catalog/catalog-view";
import { prefetchCatalogPage } from "@/lib/catalog/server-prefetch";
import { makeQueryClient } from "@/lib/query/make-query-client";

export default async function CatalogPage() {
  const queryClient = makeQueryClient();
  const { filterOptions, list } = await prefetchCatalogPage(queryClient, "in_stock");

  return (
    <div className="px-3 py-4 md:px-4">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <CatalogView
          scope="in_stock"
          initialFilterOptions={filterOptions}
          initialList={list}
        />
      </HydrationBoundary>
    </div>
  );
}
