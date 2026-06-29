import { SVA_VALUES } from "@/lib/home/constants";
import { cn } from "@/lib/utils";

import { HomeSectionHeading } from "./home-section-heading";

export function HomeValues() {
  return (
    <section aria-labelledby="home-values-title" data-testid="home-values">
      <HomeSectionHeading
        id="home-values-title"
        title="Почему партнёры выбирают SVA"
        subtitle="Семь принципов работы."
      />

      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {SVA_VALUES.map((v, index) => {
          const Icon = v.icon;
          return (
            <li
              key={v.num}
              className={cn(
                "home-card-lift home-fade-in flex gap-3 rounded-[var(--radius-lg)] border border-border bg-card p-3.5 sm:p-4",
                index % 2 === 1 && "home-fade-in-delay-1",
                index % 3 === 2 && "home-fade-in-delay-2",
              )}
            >
              <span className="home-value-num shrink-0" aria-hidden>
                {v.num}
              </span>
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-1.5">
                  <Icon className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden />
                  <h3 className="home-display truncate text-sm font-medium">{v.title}</h3>
                </div>
                <p className="home-body line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                  {v.description}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
