"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { useClientSession } from "@/lib/auth";
import { HOME_QUICK_ACTIONS } from "@/lib/home/constants";

import { HomeSectionHeading } from "./home-section-heading";

export function HomeQuickActions() {
  const { loggedIn } = useClientSession();

  return (
    <section aria-labelledby="home-actions-title" data-testid="home-quick-actions">
      <HomeSectionHeading id="home-actions-title" title="Быстрый старт" />

      <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {HOME_QUICK_ACTIONS.map((action) => {
          const href = loggedIn ? action.href : action.hrefGuest;
          return (
            <li key={action.id}>
              <Link
                href={href}
                className="home-card-lift group flex h-full min-h-[5.5rem] flex-col justify-between rounded-[var(--radius-lg)] border border-border bg-card p-3 sm:min-h-[6rem] sm:p-3.5"
              >
                <span className="flex items-start justify-between gap-1">
                  <span className="home-display text-xs font-medium leading-snug sm:text-sm">
                    {action.title}
                  </span>
                  <ArrowUpRight
                    className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </span>
                <span className="home-body mt-2 line-clamp-2 text-[10px] leading-snug text-muted-foreground sm:text-xs">
                  {action.description}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
