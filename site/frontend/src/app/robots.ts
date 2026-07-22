import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_PUBLIC_URL ||
  process.env.PUBLIC_SITE_URL ||
  "https://svabot.ru";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/catalog", "/catalog/", "/faq", "/seasonality"],
        disallow: [
          "/admin/",
          "/account/",
          "/profile/",
          "/orders/",
          "/cart/",
          "/checkout/",
          "/welcome/",
          "/register/",
          "/login/",
          "/forgot-password/",
          "/set-password/",
          "/auth-required/",
          "/anketa/",
          "/api/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
