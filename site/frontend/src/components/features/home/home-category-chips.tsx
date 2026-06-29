"use client";

import Link from "next/link";

import { ErrorState } from "@/components/feedback/error-state";
import { useClientSession } from "@/lib/auth";
import { HOME_FALLBACK_CATEGORIES } from "@/lib/home/constants";
import {
  catalogErrorMessage,
  useCatalogFilterOptions,
} from "@/lib/catalog/queries";
import { cn } from "@/lib/utils";

import { HomeSectionHeading } from "./home-section-heading";

function categoryHref(categoryId: string): string {
  return `/catalog?category=${encodeURIComponent(categoryId)}`;
}

const chipClass =
  "home-card-lift inline-flex items-center rounded-full border border-border bg-card px-3 py-1.5 text-xs sm:px-3.5 sm:py-2 sm:text-sm";

export function HomeCategoryChips() {
  const loggedIn = useClientSession();
  const { data, isLoading, isError, error, refetch } = useCatalogFilterOptions("in_stock");

  const categories = loggedIn
    ? [...(data?.categories ?? [])]
        .sort((a, b) => b.product_count - a.product_count)
        .slice(0, 8)
    : [];

  return (
    <section aria-labelledby="home-categories-title" data-testid="home-categories">
      <HomeSectionHeading id="home-categories-title" title="Категории" />

      {!loggedIn ? (
        <div className="flex flex-wrap gap-2">
          {HOME_FALLBACK_CATEGORIES.map((name) => (
            <Link key={name} href="/catalog" className={chipClass}>
              {name}
            </Link>
          ))}
        </div>
      ) : isLoading ? (
        <div className="flex flex-wrap gap-2" aria-hidden>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 w-20 sva-state-shimmer rounded-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Категории не подгрузились"
          message={catalogErrorMessage(error)}
          onRetry={() => refetch()}
          compact
        />
      ) : categories.length === 0 ? (
        <p className="text-sm text-muted-foreground">Категории появятся после обновления каталога.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Link key={cat.id} href={categoryHref(cat.id)} className={chipClass}>
              {cat.name}
              <span className="ml-1 text-[10px] text-muted-foreground tabular-nums">
                {cat.product_count}
              </span>
            </Link>
          ))}
          <Link
            href="/catalog"
            className={cn(chipClass, "border-foreground/20 font-medium")}
          >
            Весь каталог
          </Link>
        </div>
      )}
    </section>
  );
}
