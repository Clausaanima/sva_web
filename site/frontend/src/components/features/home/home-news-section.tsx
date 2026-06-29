"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { HOME_NEWS } from "@/lib/home/content";
import { cn } from "@/lib/utils";

import { HomeSectionHeading } from "./home-section-heading";

function formatNewsDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function HomeNewsSection() {
  const items = [...HOME_NEWS]
    .sort((a, b) => {
      if (a.priority === b.priority) return b.date.localeCompare(a.date);
      return a.priority === "high" ? -1 : 1;
    })
    .slice(0, 3);

  return (
    <section aria-labelledby="home-news-title" data-testid="home-news">
      <HomeSectionHeading id="home-news-title" title="Главное" />

      <ul className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
        {items.map((item, i) => (
          <li
            key={item.id}
            className={cn(
              "home-card-lift home-fade-in flex flex-col rounded-[var(--radius-lg)] border border-border bg-card p-3.5 sm:p-4",
              i === 1 && "home-fade-in-delay-1",
              i === 2 && "home-fade-in-delay-2",
            )}
          >
            <div className="mb-2 flex items-center justify-between gap-2 text-[10px] sm:text-xs">
              <span className="font-medium text-muted-foreground">{item.tag}</span>
              {item.priority === "high" ? (
                <span className="rounded-sm border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                  Важно
                </span>
              ) : null}
            </div>
            <time className="text-[10px] text-muted-foreground" dateTime={item.date}>
              {formatNewsDate(item.date)}
            </time>
            <h3 className="home-display mt-1.5 line-clamp-2 text-sm font-medium leading-snug">
              {item.title}
            </h3>
            <p className="home-body mt-1.5 line-clamp-2 flex-1 text-xs text-muted-foreground">
              {item.excerpt}
            </p>
            <Link
              href={item.href}
              className="home-body mt-3 inline-flex items-center gap-1 text-xs text-foreground underline-offset-2 hover:underline"
            >
              Открыть
              <ArrowRight className="size-3" strokeWidth={1.5} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
