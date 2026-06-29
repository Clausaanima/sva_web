"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { useHomeBanners } from "@/lib/banners/api";
import { bannerImageSrc } from "@/lib/banners/fetch-banners";
import type { HomeBannerList } from "@/lib/banners/types";
import { cn } from "@/lib/utils";

import { HomeSectionHeading } from "./home-section-heading";

type HomeBannersSectionProps = {
  initialBanners?: HomeBannerList;
};

export function HomeBannersSection({ initialBanners }: HomeBannersSectionProps) {
  const { data } = useHomeBanners(initialBanners);
  const items = (data?.items ?? []).slice(0, 3);

  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="home-banners-title" data-testid="home-banners">
      <HomeSectionHeading id="home-banners-title" title="Главное" />

      <ul className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
        {items.map((item, i) => {
          const img = bannerImageSrc(item.image_url);
          const href = item.link_url || "/catalog";
          return (
            <li
              key={item.id}
              className={cn(
                "home-card-lift home-fade-in overflow-hidden rounded-[var(--radius-lg)] border border-border bg-card",
                i === 1 && "home-fade-in-delay-1",
                i === 2 && "home-fade-in-delay-2",
              )}
            >
              {img ? (
                <div className="relative aspect-[16/9] w-full bg-muted/30">
                  <Image
                    src={img}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 33vw"
                  />
                </div>
              ) : null}
              <div className="flex flex-col p-3.5 sm:p-4">
                <h3 className="home-display line-clamp-2 text-sm font-medium leading-snug">
                  {item.title}
                </h3>
                {item.subtitle ? (
                  <p className="home-body mt-1.5 line-clamp-3 flex-1 text-xs text-muted-foreground">
                    {item.subtitle}
                  </p>
                ) : null}
                <Link
                  href={href}
                  className="home-body mt-3 inline-flex items-center gap-1 text-xs text-foreground underline-offset-2 hover:underline"
                >
                  Открыть
                  <ArrowRight className="size-3" strokeWidth={1.5} aria-hidden />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
