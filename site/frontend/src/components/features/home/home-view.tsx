"use client";

import "@/app/home-page.css";

import { useClientSession } from "@/lib/auth";
import type { HomeBannerList } from "@/lib/banners/types";
import type { FaqList } from "@/lib/faq/types";
import type { CompanyCatalogStats } from "@/lib/home/company-facts";

import { HomeBannersSection } from "./home-banners-section";
import { HomeCategoryChips } from "./home-category-chips";
import { HomeCompanyFacts } from "./home-company-facts";
import { HomeFloralDivider } from "./home-floral-divider";
import { HomeFaqPreview } from "./home-faq-preview";
import { HomeGuestPromoCta } from "./home-guest-promo-cta";
import { HomeHero } from "./home-hero";
import { HomePromoSection } from "./home-promo-section";
import { HomeQuickActions } from "./home-quick-actions";
import { HomeTeamSection } from "./home-team-section";
import { HomeValues } from "./home-values";

type HomeViewProps = {
  initialStats?: CompanyCatalogStats;
  initialFaq?: FaqList;
  initialBanners?: HomeBannerList;
};

export function HomeView({
  initialStats,
  initialFaq,
  initialBanners,
}: HomeViewProps = {}) {
  const loggedIn = useClientSession();

  return (
    <div
      className="home-page-root relative mx-auto w-full max-w-6xl px-3 py-4 sm:px-4 sm:py-6 lg:max-w-6xl"
      data-testid="home-page"
    >
      <div className="flex flex-col gap-8 sm:gap-10">
        <HomeHero />
        <HomeQuickActions />
        <HomeCompanyFacts initialStats={initialStats} />
        <HomeFloralDivider />
        <HomeBannersSection initialBanners={initialBanners} />
        <HomeCategoryChips />
        {loggedIn ? <HomePromoSection /> : <HomeGuestPromoCta />}
        <HomeValues />
        <HomeTeamSection />
        <HomeFaqPreview initialFaq={initialFaq} />
      </div>
    </div>
  );
}
