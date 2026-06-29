import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { FaqView } from "@/components/features/faq/faq-view";
import { prefetchFaqList } from "@/lib/faq/server-prefetch";
import { makeQueryClient } from "@/lib/query/make-query-client";

export default async function FaqPage() {
  const queryClient = makeQueryClient();
  const faq = await prefetchFaqList(queryClient);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <FaqView initialFaq={faq} />
    </HydrationBoundary>
  );
}
