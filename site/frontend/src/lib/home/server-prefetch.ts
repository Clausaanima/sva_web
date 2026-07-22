import type { QueryClient } from "@tanstack/react-query";

import { prefetchFaqList } from "@/lib/faq/server-prefetch";
import type { FaqList } from "@/lib/faq/types";
import { prefetchHomeStock } from "@/lib/home-stock/server-prefetch";
import type { HomeStockCardList } from "@/lib/home-stock/types";

export type HomePrefetch = {
  faq: FaqList;
  homeStock: HomeStockCardList;
};

// Баннеры не префетчим: в текущей HomeView блока баннеров нет (P1-7).
export async function prefetchHomePage(queryClient: QueryClient): Promise<HomePrefetch> {
  const [faq, homeStock] = await Promise.all([
    prefetchFaqList(queryClient),
    prefetchHomeStock(queryClient),
  ]);
  return { faq, homeStock };
}
