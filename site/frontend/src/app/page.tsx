import type { Metadata } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import "@/styles/catalog-product-card-route.css";

import { HomeView } from "@/components/features/home/home-view";
import { AppShell } from "@/components/layout/app-shell";
import { prefetchHomePage } from "@/lib/home/server-prefetch";
import { makeQueryClient } from "@/lib/query/make-query-client";

export const metadata: Metadata = {
  title: "SVA Flora — оптовая платформа",
  description:
    "B2B-кабинет оптовых закупок срезанных цветов: каталог, предзаказ транзита, история заказов.",
  openGraph: {
    title: "SVA Flora — оптовая платформа срезанных цветов",
    description:
      "Оптовые закупки срезанных цветов напрямую. Каталог, предзаказ, синхронизация заказов.",
    url: "/",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "SVA Flora Group",
  url: "https://svabot.ru",
  description: "Оптовая торговля срезанными цветами. B2B-платформа.",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "sales",
    availableLanguage: "Russian",
  },
};

export default async function HomePage() {
  const queryClient = makeQueryClient();
  const { faq, homeStock } = await prefetchHomePage(queryClient);

  return (
    <AppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <HomeView initialFaq={faq} initialHomeStock={homeStock} />
      </HydrationBoundary>
    </AppShell>
  );
}
