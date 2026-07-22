"use client";

import { ErrorState } from "@/components/feedback/error-state";
import { mergeFactCards, type CompanyCatalogStats } from "@/lib/home/company-facts";
import { useCompanyCatalogStats } from "@/lib/home/company-stats-api";

type HomeCompanyFactsProps = {
  initialStats?: CompanyCatalogStats;
};

export function HomeCompanyFacts({ initialStats }: HomeCompanyFactsProps = {}) {
  const { data: catalog, isLoading, isError } = useCompanyCatalogStats(initialStats);
  const cards = mergeFactCards(isError ? null : catalog).slice(0, 6);

  return (
    <section
      className="home-facts-compact home-facts-compact--centered"
      aria-label="Показатели SVA"
      data-testid="home-company-facts"
    >
      {isLoading ? (
        <ul className="home-facts-compact__list" aria-hidden>
          {Array.from({ length: 6 }).map((_, i) => (
            <li key={i} className="h-6 w-28 sva-state-shimmer rounded-md" />
          ))}
        </ul>
      ) : isError ? (
        <ErrorState
          title="Цифры"
          message="Срез каталога временно недоступен."
          compact
          className="border-0 bg-transparent p-0"
        />
      ) : (
        <ul className="home-facts-compact__list">
          {cards.map((card) => (
            <li key={card.id} className="home-facts-compact__item">
              <span className="home-facts-compact__value tabular-nums">{card.value}</span>
              <span className="home-facts-compact__label">{card.label}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
