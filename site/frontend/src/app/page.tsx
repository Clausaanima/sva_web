import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { HomeView } from "@/components/features/home/home-view";
import { AppShell } from "@/components/layout/app-shell";
import { prefetchHomePage } from "@/lib/home/server-prefetch";
import { makeQueryClient } from "@/lib/query/make-query-client";

export default async function HomePage() {
  const queryClient = makeQueryClient();
  const { stats, faq, banners } = await prefetchHomePage(queryClient);

  return (
    <AppShell>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <HomeView initialStats={stats} initialFaq={faq} initialBanners={banners} />
      </HydrationBoundary>
    </AppShell>
  );
}
