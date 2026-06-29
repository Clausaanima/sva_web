import type { Metadata } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { ProductDetailView } from "@/components/features/catalog/product-detail-view";
import {
  fetchCatalogProduct,
  ProductNotFoundError,
} from "@/lib/catalog/fetch-catalog";
import { prefetchProductDetail } from "@/lib/catalog/server-prefetch";
import { makeQueryClient } from "@/lib/query/make-query-client";

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const product = await fetchCatalogProduct(id, "in_stock");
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

export default async function ProductDetailPage({ params }: PageProps) {
  const { id } = await params;
  const queryClient = makeQueryClient();

  let initialProduct;
  let initialVariants;
  try {
    ({ product: initialProduct, variants: initialVariants } =
      await prefetchProductDetail(queryClient, id, "in_stock"));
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
      />
    </HydrationBoundary>
  );
}
