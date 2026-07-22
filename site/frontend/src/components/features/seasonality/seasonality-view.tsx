"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useMemo, useState } from "react";

import { SeasonalityArticleCard } from "@/components/features/seasonality/seasonality-feed-post";
import { SeasonalitySupplyCalendar } from "@/components/features/seasonality/seasonality-supply-calendar";
import { useSeasonalityPosts } from "@/lib/seasonality/api";
import { localDateKey } from "@/lib/seasonality/calendar";
import {
  SEASONALITY_SECTIONS,
  isSeasonalitySectionId,
  type SeasonalitySectionId,
} from "@/lib/seasonality/sections";
import type { SeasonalityPostList } from "@/lib/seasonality/types";
import { cn } from "@/lib/utils";

import "@/app/seasonality-page.css";

type SeasonalityViewProps = {
  initialPosts?: SeasonalityPostList;
  compact?: boolean;
};

function seasonalityTabHref(section: SeasonalitySectionId): string {
  return section === "season" ? "/seasonality" : `/seasonality?section=${section}`;
}

function SeasonalityViewContent({ initialPosts, compact = false }: SeasonalityViewProps) {
  const { data, isLoading } = useSeasonalityPosts(initialPosts);
  const items = data?.items ?? [];
  const supplySchedule = data?.supply_schedule ?? [];
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const section = useMemo((): SeasonalitySectionId => {
    const raw = searchParams.get("section");
    return raw && isSeasonalitySectionId(raw) ? raw : "season";
  }, [searchParams]);

  const navigateSection = useCallback(
    (next: SeasonalitySectionId) => {
      setSelectedDay(null);
      const params = new URLSearchParams(searchParams.toString());
      if (next === "season") {
        params.delete("section");
      } else {
        params.set("section", next);
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const sectionPosts = useMemo(
    () => items.filter((post) => (post.section ?? "season") === section),
    [items, section],
  );

  const tagsByDate = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const day of supplySchedule) {
      if (day.date && day.tags.length > 0) {
        map.set(day.date, day.tags);
      }
    }
    return map;
  }, [supplySchedule]);

  const selectedDayTags = selectedDay
    ? (tagsByDate.get(localDateKey(selectedDay)) ?? [])
    : [];

  const hasContent =
    items.length > 0 || supplySchedule.some((day) => day.tags.length > 0);

  if (!isLoading && !hasContent) {
    return (
      <div className="px-3 py-8 md:px-4" data-testid="seasonality-empty">
        <p className="text-sm text-muted-foreground">
          Публикации появятся здесь — сезон, график поставок и обзор рынка.
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn("seasonality-page px-3 py-4 pb-8 md:px-4", !compact && "mx-auto max-w-3xl")}
      data-testid="seasonality-page"
    >
      {!compact ? (
        <nav
          className="seasonality-tabs"
          aria-label="Подразделы"
          data-testid="seasonality-section-nav"
        >
          {SEASONALITY_SECTIONS.map((item) => (
            <Link
              key={item.id}
              href={seasonalityTabHref(item.id)}
              scroll={false}
              className={cn(
                "seasonality-tabs__btn",
                section === item.id && "seasonality-tabs__btn--active",
              )}
              aria-current={section === item.id ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigateSection(item.id);
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}

      {section === "supply" && !compact ? (
        <div className="mb-2">
          {supplySchedule.length > 0 ? (
            <>
              <SeasonalitySupplyCalendar
                schedule={supplySchedule}
                selectedDay={selectedDay}
                onSelectDay={setSelectedDay}
              />
              {selectedDay && selectedDayTags.length > 0 ? (
                <section
                  className="seasonality-calendar-detail"
                  aria-live="polite"
                  data-testid="seasonality-supply-day-detail"
                >
                  <p className="seasonality-calendar-detail__kicker">Поставки</p>
                  <h2 className="seasonality-calendar-detail__title">
                    {selectedDay.toLocaleDateString("ru-RU", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
                  </h2>
                  <ul className="seasonality-calendar-detail__list">
                    {selectedDayTags.map((tag) => (
                      <li key={tag}>
                        <span className="seasonality-calendar-detail__tag">{tag}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="seasonality-calendar-detail__close"
                    onClick={() => setSelectedDay(null)}
                  >
                    Скрыть
                  </button>
                </section>
              ) : null}
            </>
          ) : isLoading ? (
            <p className="text-sm text-muted-foreground">Загрузка календаря…</p>
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="seasonality-section-empty">
              График поставок пока не заполнен.
            </p>
          )}
        </div>
      ) : null}

      {section !== "supply" ? (
        isLoading && items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Загрузка…</p>
        ) : sectionPosts.length === 0 ? (
          <p className="text-sm text-muted-foreground" data-testid="seasonality-section-empty">
            В этом подразделе пока нет публикаций.
          </p>
        ) : (
          <ul className="seasonality-article-list">
            {sectionPosts.map((post) => (
              <li key={post.id}>
                <SeasonalityArticleCard
                  post={post}
                  variant="feed"
                  onSectionClick={navigateSection}
                />
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}

export function SeasonalityView(props: SeasonalityViewProps) {
  return (
    <Suspense fallback={<p className="px-3 py-8 text-sm text-muted-foreground">Загрузка…</p>}>
      <SeasonalityViewContent {...props} />
    </Suspense>
  );
}
