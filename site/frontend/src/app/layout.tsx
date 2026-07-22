import type { Metadata } from "next";

import { Providers } from "@/components/providers";

import "./globals.css";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_PUBLIC_URL ||
  process.env.PUBLIC_SITE_URL ||
  "https://svabot.ru";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SVA Flora — оптовая платформа",
    template: "%s — SVA Flora",
  },
  description:
    "B2B-платформа SVA Flora Group: оптовая торговля срезанными цветами. Каталог, предзаказ, синхронизация с 1С.",
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: SITE_URL,
    siteName: "SVA Flora",
    title: "SVA Flora — оптовая платформа срезанных цветов",
    description:
      "B2B-кабинет оптовых закупок срезанных цветов: каталог, предзаказ транзита, история заказов.",
    images: [
      {
        url: "/og-default.jpg",
        width: 1200,
        height: 630,
        alt: "SVA Flora — оптовая платформа",
      },
    ],
  },
  icons: {
    icon: [
      { url: "/icon.png", media: "(prefers-color-scheme: light)" },
      { url: "/icon-dark.png", media: "(prefers-color-scheme: dark)" },
    ],
    apple: "/apple-icon.png",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
