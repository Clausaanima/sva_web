import type { Metadata } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { ProductDetailView } from "@/components/features/catalog/product-detail-view";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import {
  fetchCatalogProduct,
  ProductNotFoundError,
} from "@/lib/catalog/fetch-catalog";
import { prefetchProductDetail } from "@/lib/catalog/server-prefetch";
import { makeQueryClient } from "@/lib/query/make-query-client";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ scope?: string }>;
};

function parseScope(value: string | undefined): CatalogScope {
  return value === "transit" ? "transit" : "in_stock";
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { scope: scopeParam } = await searchParams;
  const scope = parseScope(scopeParam);
  try {
    const product = await fetchCatalogProduct(id, scope);
    const description =
      product.description?.trim() ||
      [product.category_name, product.country].filter(Boolean).join(" · ") ||
      "Карточка товара SVA Flora";
    return {
      title: `${product.name} — SVA Flora`,
      description,
    };
  } catch {
    return {
      title: "Каталог — SVA Flora",
    };
  }
}

export default async function ProductDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { scope: scopeParam } = await searchParams;
  const scope = parseScope(scopeParam);
  const queryClient = makeQueryClient();

  let initialProduct;
  let initialVariants;
  let initialTransitProduct;
  let initialTransitVariants;
  try {
    const prefetched = await prefetchProductDetail(queryClient, id, scope);
    if (prefetched.product) {
      if (scope === "transit") {
        initialTransitProduct = prefetched.product;
        initialTransitVariants = prefetched.variants;
      } else {
        initialProduct = prefetched.product;
        initialVariants = prefetched.variants;
      }
    }
  } catch (e) {
    if (!(e instanceof ProductNotFoundError)) {
      throw e;
    }
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductDetailView
        params={params}
        initialProduct={initialProduct}
        initialVariants={initialVariants}
        initialTransitProduct={initialTransitProduct}
        initialTransitVariants={initialTransitVariants}
      />
    </HydrationBoundary>
  );
}
