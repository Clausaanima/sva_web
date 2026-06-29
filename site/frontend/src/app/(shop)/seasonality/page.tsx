import type { Metadata } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { SeasonalityView } from "@/components/features/seasonality/seasonality-view";
import { prefetchSeasonalityPosts } from "@/lib/seasonality/server-prefetch";
import { makeQueryClient } from "@/lib/query/make-query-client";

export const metadata: Metadata = {
  title: "Сезонность — SVA Flora",
  description:
    "Подборки цветов по сезону, тренды и рекомендации для оптовых клиентов SVA Flora.",
};

export default async function SeasonalityPage() {
  const queryClient = makeQueryClient();
  const posts = await prefetchSeasonalityPosts(queryClient);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SeasonalityView initialPosts={posts} />
    </HydrationBoundary>
  );
}
