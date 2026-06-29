"use client";

import Link from "next/link";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { ManagerContactCard } from "@/components/features/checkout/manager-contact-card";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { buttonVariants } from "@/components/ui/button";
import { useClientSession } from "@/lib/auth";
import { useFaqList, type FaqCategory } from "@/lib/faq/api";
import type { FaqList } from "@/lib/faq/types";
import { highlightText, matchesFaqQuery } from "@/lib/faq/highlight";
import { useMyManager } from "@/lib/profile/api";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full min-h-11 rounded-xl border border-muted-foreground/60 bg-background pl-10 pr-10 py-2 text-sm outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

type FaqViewProps = {
  embedded?: boolean;
  initialFaq?: FaqList;
};

function FaqAccordionItem({
  item,
  query,
  defaultOpen,
}: {
  item: { id: string; question: string; answer: string };
  query: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen ?? false);

  return (
    <div
      className="border-b border-border last:border-b-0"
      id={`faq-${item.id}`}
      data-testid="faq-item"
    >
      <button
        type="button"
        className="flex w-full items-start justify-between gap-3 py-3.5 text-left text-sm font-medium transition-colors hover:text-foreground"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{highlightText(item.question, query)}</span>
        <span
          className={cn(
            "mt-0.5 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-45",
          )}
          aria-hidden
        >
          +
        </span>
      </button>
      {open ? (
        <div className="pb-4 text-sm leading-relaxed text-muted-foreground">
          {highlightText(item.answer, query)}
        </div>
      ) : null}
    </div>
  );
}

function filterCategories(
  categories: FaqCategory[],
  query: string,
): FaqCategory[] {
  const q = query.trim();
  if (!q) {
    return categories;
  }
  return categories
    .map((cat) => ({
      ...cat,
      items: cat.items.filter((item) => matchesFaqQuery(item, q)),
    }))
    .filter((cat) => cat.items.length > 0);
}

export function FaqView({ embedded = false, initialFaq }: FaqViewProps) {
  const searchParams = useSearchParams();
  const { data, isLoading, isError } = useFaqList(initialFaq);
  const loggedIn = useClientSession();
  const { data: manager } = useMyManager(loggedIn);

  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [activeCategory, setActiveCategory] = useState(
    () => searchParams.get("category") ?? "",
  );

  const categories = data?.categories ?? [];
  const filtered = useMemo(
    () => filterCategories(categories, query),
    [categories, query],
  );

  useEffect(() => {
    if (activeCategory && filtered.some((c) => c.id === activeCategory)) {
      return;
    }
    if (filtered[0]?.id) {
      setActiveCategory(filtered[0].id);
    }
  }, [filtered, activeCategory]);

  const active =
    filtered.find((c) => c.id === activeCategory) ?? filtered[0] ?? null;
  const totalMatches = filtered.reduce((n, c) => n + c.items.length, 0);

  return (
    <div
      className={cn(!embedded && "px-3 py-4 md:px-4")}
      data-testid="faq-page"
    >
      {!embedded ? (
        <header className="mb-6 max-w-2xl">
          <h1
            className="mb-2 text-2xl font-normal sm:text-3xl"
            style={{ fontFamily: "var(--font-accent)" }}
          >
            Помощь и ответы
          </h1>
          <p className="text-sm text-muted-foreground">
            Ответы на частые вопросы по заказам, каталогу и доступу. Материалы
            обновляются из базы знаний SVA.
          </p>
        </header>
      ) : (
        <header className="mb-4 max-w-2xl">
          <h2 className="text-lg font-medium">Помощь и ответы</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Быстрые ответы без обращения в поддержку
          </p>
        </header>
      )}

      <div className="relative mb-5 max-w-xl">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по вопросам…"
          className={inputClass}
          aria-label="Поиск по вопросам"
          data-testid="faq-search"
        />
        {query ? (
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
            aria-label="Очистить поиск"
            onClick={() => setQuery("")}
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <LoadingState
          title="Собираем ответы"
          context="faq"
          className="max-w-none border-0 bg-transparent py-6"
        />
      ) : isError ? (
        <ErrorState
          title="Раздел помощи не загрузился"
          message="Попробуйте обновить страницу. Если вопрос срочный — контакты менеджера ниже на этой же странице."
          onRetry={() => window.location.reload()}
          compact
        />
      ) : filtered.length === 0 ? (
        <div
          className="rounded-[var(--radius-lg)] border border-border p-6 text-center"
          data-testid="faq-empty"
        >
          <p className="text-sm text-muted-foreground">
            {query.trim()
              ? "Ничего не найдено. Попробуйте другие слова или сбросьте поиск."
              : "Раздел помощи пока пуст."}
          </p>
          {query.trim() ? (
            <button
              type="button"
              className="mt-3 text-sm text-[var(--accent-green)] underline"
              onClick={() => setQuery("")}
            >
              Сбросить поиск
            </button>
          ) : null}
        </div>
      ) : (
        <>
          {query.trim() ? (
            <p className="mb-3 text-xs text-muted-foreground">
              Найдено: {totalMatches}{" "}
              {totalMatches === 1 ? "ответ" : totalMatches < 5 ? "ответа" : "ответов"}
            </p>
          ) : null}

          <div className="flex gap-2 overflow-x-auto pb-2 md:hidden">
            {filtered.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-xs transition-colors",
                  activeCategory === cat.id
                    ? "border-foreground bg-surface text-foreground"
                    : "border-muted-foreground/60 text-muted-foreground",
                )}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.title}
              </button>
            ))}
          </div>

          <div className="lg:grid lg:grid-cols-[minmax(200px,240px)_minmax(0,1fr)] lg:gap-6">
            <nav
              className="mb-4 hidden lg:block"
              aria-label="Категории вопросов"
            >
              <ul className="space-y-1">
                {filtered.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      className={cn(
                        "w-full rounded-lg px-3 py-2 text-left text-sm transition-colors",
                        activeCategory === cat.id
                          ? "bg-surface font-medium text-foreground"
                          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                      )}
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      {cat.title}
                      <span className="ml-1 text-xs text-muted-foreground">
                        ({cat.items.length})
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <section
              className="rounded-[var(--radius-lg)] border border-border bg-background px-4 sm:px-5"
              aria-labelledby="faq-category-title"
            >
              {active ? (
                <>
                  <h2
                    id="faq-category-title"
                    className="border-b border-border py-3 text-base font-medium"
                  >
                    {active.title}
                  </h2>
                  {active.items.map((item, index) => (
                    <FaqAccordionItem
                      key={item.id}
                      item={item}
                      query={query}
                      defaultOpen={query.trim().length > 0 && index === 0}
                    />
                  ))}
                </>
              ) : null}
            </section>
          </div>
        </>
      )}

      <section
        className="mt-8 rounded-[var(--radius-lg)] border border-[var(--accent-green)]/30 bg-surface p-4 sm:p-5"
        data-testid="faq-support"
      >
        <h2 className="mb-2 text-lg font-medium">Не нашли ответ?</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Менеджер SVA поможет с заказом, документами и доступом к кабинету. Пожелания по
          качеству и ассортименту — в{" "}
          <Link href="/anketa" className="underline hover:text-foreground">
            опросе для клиентов
          </Link>
          .
        </p>
        {loggedIn && manager ? (
          <ManagerContactCard contact={manager} />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Link href="/login" className={buttonVariants()}>
              Войти в кабинет
            </Link>
            <Link href="/catalog" className={buttonVariants({ variant: "outline" })}>
              В каталог
            </Link>
          </div>
        )}
        {loggedIn ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Контакты менеджера также в{" "}
            <Link href="/profile?tab=manager" className="underline hover:text-foreground">
              кабинете
            </Link>
            .
          </p>
        ) : null}
      </section>
    </div>
  );
}
