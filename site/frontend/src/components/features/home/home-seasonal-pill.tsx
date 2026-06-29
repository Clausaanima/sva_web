"use client";

import { getSeasonalContext } from "@/lib/home/season";
import { cn } from "@/lib/utils";

export function HomeSeasonalPill() {
  const season = getSeasonalContext();
  const Icon = season.icon;

  return (
    <p
      className={cn(
        "home-season-pill home-body mb-4 inline-flex max-w-full items-start gap-2 rounded-md border border-border bg-background/80 px-3 py-2 text-left text-xs sm:items-center sm:text-sm",
      )}
      data-testid="home-seasonal-pill"
      role="status"
    >
      <Icon
        className="mt-0.5 size-4 shrink-0 text-[var(--accent-green)] sm:mt-0"
        strokeWidth={1.5}
        aria-hidden
      />
      <span className="min-w-0 leading-snug">
        <span className="home-display font-medium text-foreground">{season.greeting}</span>
      </span>
    </p>
  );
}
