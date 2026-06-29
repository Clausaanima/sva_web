"use client";

import Link from "next/link";

import { ManagerContactCard } from "@/components/features/checkout/manager-contact-card";
import { LoadingState } from "@/components/feedback/loading-state";
import { buttonVariants } from "@/components/ui/button";
import { useClientSession } from "@/lib/auth";
import { SVA_TEAM_ROLES } from "@/lib/home/content";
import { useMyManager } from "@/lib/profile/api";
import { cn } from "@/lib/utils";

import { HomeSectionHeading } from "./home-section-heading";

export function HomeTeamSection() {
  const loggedIn = useClientSession();
  const { data: manager, isLoading } = useMyManager(loggedIn);

  return (
    <section aria-labelledby="home-team-title" data-testid="home-team">
      <HomeSectionHeading
        id="home-team-title"
        title="Команда SVA"
        subtitle="Закупки, логистика, B2B-поддержка и сервис платформы — одна связка."
      />

      <ul className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
        {SVA_TEAM_ROLES.map((role) => {
          const Icon = role.icon;
          return (
            <li
              key={role.id}
              className="home-card-lift rounded-[var(--radius-lg)] border border-border bg-card p-3 sm:p-3.5"
            >
              <Icon
                className="mb-2 size-5 text-muted-foreground sm:size-6"
                strokeWidth={1.5}
                aria-hidden
              />
              <h3 className="home-display text-xs font-medium sm:text-sm">{role.title}</h3>
              <p className="home-body mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground sm:text-xs">
                {role.description}
              </p>
            </li>
          );
        })}
      </ul>

      <div className="rounded-[var(--radius-lg)] border border-border bg-card p-4 sm:p-5">
        <h3 className="home-display mb-3 text-sm font-medium sm:text-base">
          {loggedIn ? "Ваш менеджер" : "Менеджер после входа"}
        </h3>

        {!loggedIn ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="home-body text-xs text-muted-foreground sm:text-sm">
              Контакты для согласования заказа — в кабинете.
            </p>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <Link href="/login?from=/" className={cn(buttonVariants({ size: "sm" }))}>
                Войти
              </Link>
              <Link
                href="/register"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Заявка
              </Link>
            </div>
          </div>
        ) : isLoading ? (
          <LoadingState title="Контакты менеджера" context="profile" compact />
        ) : manager ? (
          <>
            <ManagerContactCard contact={manager} />
            <Link
              href="/profile?tab=manager"
              className="home-body mt-2 inline-block text-xs text-foreground underline sm:text-sm"
            >
              Кабинет → менеджер
            </Link>
          </>
        ) : (
          <p className="home-body text-xs text-muted-foreground sm:text-sm">
            Назначим после первого заказа. Пока — раздел{" "}
            <Link href="/faq" className="underline">
              Помощь
            </Link>
            .
          </p>
        )}
      </div>
    </section>
  );
}
