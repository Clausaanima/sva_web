"use client";

import "@/app/home-page.css";

import type { FaqList } from "@/lib/faq/types";
import type { HomeStockCardList } from "@/lib/home-stock/types";

import { HomeFaqPreview } from "./home-faq-preview";
import { HomeHowWeWork } from "./home-how-we-work";
import { HomeLandHero } from "./home-land-hero";
import { HomeLandRegister } from "./home-land-register";
import { HomeLandSeason } from "./home-land-season";
import { HomeLandStock } from "./home-land-stock";

type HomeViewProps = {
  initialFaq?: FaqList;
  initialHomeStock?: HomeStockCardList;
};

export function HomeView({
  initialFaq,
  initialHomeStock,
}: HomeViewProps = {}) {
  return (
    <div className="land-page" data-testid="home-page">
      <HomeLandHero />
      <div className="land-page__pad">
        <HomeLandStock initialData={initialHomeStock} />
      </div>
      <HomeLandRegister />
      <div className="land-page__pad">
        <HomeHowWeWork />
      </div>
      <HomeLandSeason />
      <div className="land-page__pad">
        <HomeFaqPreview initialFaq={initialFaq} />
      </div>
    </div>
  );
}
