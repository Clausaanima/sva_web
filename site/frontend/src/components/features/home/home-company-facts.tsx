"use client";

import { BarChart3, Database, ShieldCheck } from "lucide-react";

import { ErrorState } from "@/components/feedback/error-state";
import { mergeFactCards, type CompanyCatalogStats } from "@/lib/home/company-facts";
import { useCompanyCatalogStats } from "@/lib/home/company-stats-api";
import { cn } from "@/lib/utils";

import { HomeSectionHeading } from "./home-section-heading";

function FactCard({
  value,
  label,
  detail,
  source,
  index,
}: {
  value: string;
  label: string;
  detail: string;
  source: "verified" | "catalog";
  index: number;
}) {
  return (
    <li
      className={cn(
        "home-card-lift home-fade-in flex flex-col rounded-[var(--radius-lg)] border border-border bg-card p-3.5 sm:p-4",
        index % 2 === 1 && "home-fade-in-delay-1",
        index % 3 === 2 && "home-fade-in-delay-2",
      )}
    >
      <p
        className={cn(
          "home-stat-value home-display text-2xl font-normal tabular-nums tracking-tight sm:text-3xl",
          source === "verified" && "home-stat-verified",
        )}
      >
        {value}
      </p>
      <p className="home-display mt-1 text-sm font-medium text-foreground">{label}</p>
      <p className="home-body mt-1.5 flex-1 text-xs leading-snug text-muted-foreground">{detail}</p>
      <p className="home-body mt-2 flex items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground/80">
        {source === "verified" ? (
          <>
            <ShieldCheck className="size-3 text-muted-foreground" strokeWidth={1.5} aria-hidden />
            Данные компании
          </>
        ) : (
          <>
            <Database className="size-3" strokeWidth={1.5} aria-hidden />
            Каталог сейчас
          </>
        )}
      </p>
    </li>
  );
}

type HomeCompanyFactsProps = {
  initialStats?: CompanyCatalogStats;
};

export function HomeCompanyFacts({ initialStats }: HomeCompanyFactsProps = {}) {
  const { data: catalog, isLoading, isError } = useCompanyCatalogStats(initialStats);
  const cards = mergeFactCards(isError ? null : catalog);

  return (
    <section aria-labelledby="home-facts-title" data-testid="home-company-facts">
      <HomeSectionHeading
        id="home-facts-title"
        title="SVA в цифрах"
        subtitle="Не слова — показатели группы и актуальный срез каталога в кабинете."
      />

      {isLoading ? (
        <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4" aria-hidden>
          {Array.from({ length: 8 }).map((_, i) => (
            <li key={i} className="h-28 sva-state-shimmer rounded-[var(--radius-lg)]" />
          ))}
        </ul>
      ) : isError ? (
        <ErrorState
          title="Цифры каталога"
          message="Сейчас не удалось подтянуть срез из базы. Остальной сайт работает — обновите главную чуть позже."
          compact
          className="border-0 bg-transparent p-0"
        />
      ) : (
        <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {cards.map((card, index) => (
            <FactCard key={card.id} index={index} {...card} />
          ))}
        </ul>
      )}

      <p className="home-body mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <BarChart3 className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
        <span>
          Показатели с пометкой «Данные компании» — из отчётности SVA Flora Group. «Каталог сейчас»
          обновляется из базы при каждом заходе на главную.
        </span>
      </p>
    </section>
  );
}
