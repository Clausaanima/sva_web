"use client";

import Link from "next/link";

import { HomeSectionHeading } from "@/components/features/home/home-section-heading";
import { SeasonalityFeedPost } from "@/components/features/seasonality/seasonality-feed-post";
import { buttonVariants } from "@/components/ui/button";
import { useSeasonalityPosts } from "@/lib/seasonality/api";
import type { SeasonalityPostList } from "@/lib/seasonality/types";
import { cn } from "@/lib/utils";

type SeasonalityViewProps = {
  initialPosts?: SeasonalityPostList;
  compact?: boolean;
};

export function SeasonalityView({ initialPosts, compact = false }: SeasonalityViewProps) {
  const { data, isLoading } = useSeasonalityPosts(initialPosts);
  const items = data?.items ?? [];

  if (!isLoading && items.length === 0) {
    return (
      <div className="px-3 py-8 md:px-4" data-testid="seasonality-empty">
        <HomeSectionHeading
          title="Сезонность"
          subtitle="Подборки цветов по сезону появятся здесь — следите за обновлениями."
        />
      </div>
    );
  }

  return (
    <div
      className={cn("px-3 py-4 pb-8 md:px-4", !compact && "mx-auto max-w-3xl")}
      data-testid="seasonality-page"
    >
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <HomeSectionHeading title="Сезонность" />
        {!compact ? (
          <Link href="/catalog" className={buttonVariants({ variant: "outline", size: "sm" })}>
            В каталог
          </Link>
        ) : null}
      </header>

      {isLoading && items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : (
        <ul className="space-y-8">
          {items.map((post) => (
            <li key={post.id}>
              <SeasonalityFeedPost post={post} variant="feed" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
