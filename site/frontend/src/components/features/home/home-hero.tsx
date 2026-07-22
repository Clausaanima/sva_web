"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { SvaFloraLogo } from "@/components/brand/sva-flora-logo";
import { buttonVariants } from "@/components/ui/button";
import { authRequiredUrl, useClientSession } from "@/lib/auth";
import {
  buildGuestHeroCopy,
  buildLoggedInHeroCopy,
  resolveDefaultClientName,
} from "@/lib/home/hero-copy";
import { useClients, useMe } from "@/lib/orders/api";
import type { UserProfileExtended } from "@/lib/profile/api";
import { cn } from "@/lib/utils";

import { HomeHeroWash } from "./home-aurora";
import { HomeSeasonalPill } from "./home-seasonal-pill";

export function HomeHero() {
  const { loggedIn } = useClientSession();
  const { data: profile } = useMe({ enabled: loggedIn });
  const isStaff = Boolean(profile?.is_staff);
  const { data: clients } = useClients({ enabled: loggedIn && !isStaff });

  const extended = profile as UserProfileExtended | undefined;
  const firstName = profile?.full_name?.trim().split(/\s+/)[0];
  const companyName = resolveDefaultClientName(
    clients,
    extended?.default_client_id,
  );

  const copy =
    loggedIn && !isStaff
      ? buildLoggedInHeroCopy(firstName, companyName)
      : buildGuestHeroCopy();

  return (
    <section
      className="home-hero-shell home-fade-in overflow-hidden px-4 py-7 sm:px-8 sm:py-10 md:py-12"
      data-testid="home-hero"
    >
      <HomeHeroWash />

      <div className="relative z-10 flex flex-col items-center text-center lg:items-start lg:text-left">
        <div className="mb-1 hidden sm:block">
          <HomeSeasonalPill />
        </div>

        <div className="mb-4 sm:mb-5">
          <SvaFloraLogo
            width={64}
            height={64}
            className="mx-auto h-14 w-14 sm:h-16 sm:w-16 lg:mx-0"
            priority
          />
        </div>

        {copy.greetingLine ? (
          <p className="home-hero-greeting home-body mb-2 text-sm text-muted-foreground sm:mb-3 sm:text-base">
            {copy.greetingLine}
          </p>
        ) : null}

        <h1 className="home-display mb-3 max-w-2xl leading-[1.12]">
          <span className="block text-[1.55rem] font-normal text-foreground sm:text-4xl md:text-[2.35rem]">
            {copy.title}
          </span>
          {copy.titleAccent ? (
            <span className="home-hero-accent home-display mt-2 block text-[1.3rem] sm:text-[1.75rem] md:text-[1.9rem]">
              {copy.titleAccent}
            </span>
          ) : null}
        </h1>

        <p className="home-body mb-6 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
          {copy.intro}
        </p>

        <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
          <div className="flex w-full flex-col gap-1 sm:w-auto">
            <Link
              href="/catalog"
              className={cn(
                buttonVariants({ size: "lg" }),
                "home-body w-full gap-2 sm:w-auto",
              )}
            >
              Каталог в наличии
              <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
            </Link>
            <p className="home-body px-1 text-center text-[11px] text-muted-foreground sm:text-left sm:text-xs">
              Остатки в реальном времени
            </p>
          </div>
          <Link
            href={loggedIn ? "/transit" : authRequiredUrl("/transit", "transit")}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "w-full self-start sm:w-auto sm:self-auto",
            )}
          >
            Цветы в пути
          </Link>
        </div>
      </div>
    </section>
  );
}
