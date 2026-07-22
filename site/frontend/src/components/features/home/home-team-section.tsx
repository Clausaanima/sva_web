"use client";

import Link from "next/link";

import { ManagerContactCard } from "@/components/features/checkout/manager-contact-card";
import { LoadingState } from "@/components/feedback/loading-state";
import { buttonVariants } from "@/components/ui/button";
import { useClientSession } from "@/lib/auth";
import { SVA_TEAM_GROUPS } from "@/lib/home/content";
import { useMyManager } from "@/lib/profile/api";
import { cn } from "@/lib/utils";

import { HomeSectionHeading } from "./home-section-heading";

export function HomeTeamSection() {
  const { loggedIn } = useClientSession();
  const { data: manager, isLoading } = useMyManager(loggedIn);

  const tiles = SVA_TEAM_GROUPS.flatMap((group) =>
    group.roles.map((role) => ({
      ...role,
      groupTitle: group.title,
    })),
  );

  return (
    <section aria-labelledby="home-team-title" data-testid="home-team">
      <HomeSectionHeading id="home-team-title" title="Команда SVA" />

      <div className="home-puzzle-panel home-puzzle-panel--soft home-team-puzzle">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <article
              key={tile.id}
              className={cn(
                "home-puzzle-cell",
                tile.highlight && "home-puzzle-cell--accent",
              )}
            >
              <p className="home-puzzle-cell__tag">{tile.groupTitle}</p>
              <div className="flex gap-2">
                <Icon
                  className="home-puzzle-cell__icon size-3.5 shrink-0 text-muted-foreground"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <div className="min-w-0">
                  <h3 className="home-display text-xs font-medium leading-snug">{tile.title}</h3>
                  <p className="home-body mt-0.5 text-[10px] leading-snug text-muted-foreground sm:text-[11px]">
                    {tile.description}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="home-team-manager home-team-manager--soft mt-3 rounded-[var(--radius-md)] p-3 sm:p-3.5">
        <h3 className="home-display text-xs font-medium sm:text-sm">
          {loggedIn ? "Ваш менеджер" : "Личный менеджер B2B"}
        </h3>

        {!loggedIn ? (
          <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:gap-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="home-body text-[11px] leading-snug text-muted-foreground sm:text-xs">
                После регистрации закрепим контакт: заказ, документы, доставка — в мессенджерах и
                по телефону.
              </p>
              <p className="home-body text-[10px] text-muted-foreground sm:text-[11px]">
                Уже работаете с SVA — войдите. Новая компания — заявка на подключение.
              </p>
            </div>
            <div className="flex shrink-0 flex-row gap-2 sm:flex-col sm:min-w-[9.5rem]">
              <Link href="/login?from=/" className={cn(buttonVariants({ size: "sm" }), "text-xs")}>
                Войти
              </Link>
              <Link
                href="/register"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "text-xs")}
              >
                Заявка
              </Link>
            </div>
          </div>
        ) : isLoading ? (
          <LoadingState title="Менеджер" context="profile" compact className="mt-2" />
        ) : manager ? (
          <div className="mt-2">
            <ManagerContactCard contact={manager} />
            <Link
              href="/profile?tab=manager"
              className="home-body mt-1.5 inline-block text-[11px] underline"
            >
              Контакты в кабинете
            </Link>
          </div>
        ) : (
          <p className="home-body mt-1.5 text-[11px] text-muted-foreground sm:text-xs">
            Назначим после первого заказа. Вопросы — в{" "}
            <Link href="/faq" className="underline">
              помощи
            </Link>
            .
          </p>
        )}
      </div>
    </section>
  );
}
