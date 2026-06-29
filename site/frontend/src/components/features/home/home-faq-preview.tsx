"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { ErrorState } from "@/components/feedback/error-state";
import { buttonVariants } from "@/components/ui/button";
import { HOME_FAQ_PREVIEW_LIMIT } from "@/lib/home/constants";
import { pickFaqPreviewItems } from "@/lib/home/faq-preview";
import { useFaqList } from "@/lib/faq/api";
import type { FaqList } from "@/lib/faq/types";
import { cn } from "@/lib/utils";

import { HomeSectionHeading } from "./home-section-heading";

type HomeFaqPreviewProps = {
  initialFaq?: FaqList;
};

export function HomeFaqPreview({ initialFaq }: HomeFaqPreviewProps = {}) {
  const { data, isLoading, isError, refetch } = useFaqList(initialFaq);
  const items = pickFaqPreviewItems(
    data?.categories ?? [],
    HOME_FAQ_PREVIEW_LIMIT,
  );
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section
      className="rounded-[var(--radius-lg)] border border-border bg-card px-4 py-4 sm:px-5 sm:py-5"
      aria-labelledby="home-faq-title"
      data-testid="home-faq-preview"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <HomeSectionHeading id="home-faq-title" title="Помощь" className="mb-0" />
        <Link
          href="/faq"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Все вопросы
        </Link>
      </div>

      {isLoading ? (
        <ul className="space-y-2" aria-hidden>
          {Array.from({ length: 3 }).map((_, i) => (
            <li key={i} className="h-12 sva-state-shimmer rounded-lg" />
          ))}
        </ul>
      ) : isError ? (
        <ErrorState
          title="Вопросы не загрузились"
          message="Повторите попытку или откройте полный раздел помощи."
          onRetry={() => refetch()}
          compact
        />
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Раздел помощи скоро появится.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const open = openId === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-3 py-3 text-left text-sm font-medium"
                  aria-expanded={open}
                  onClick={() =>
                    setOpenId((id) => (id === item.id ? null : item.id))
                  }
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={cn(
                      "mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform",
                      open && "rotate-180",
                    )}
                    aria-hidden
                  />
                </button>
                {open ? (
                  <p className="pb-3 text-sm leading-relaxed text-muted-foreground">
                    {item.answer}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
