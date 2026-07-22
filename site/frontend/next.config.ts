import type { NextConfig } from "next";

import { buildSecurityHeaders } from "./src/lib/security/security-headers";

const apiOrigin =
  process.env.SVA_API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    // Сотни /catalog/*.jpg в dev — оптимизатор Next сильно тормозит UI.
    unoptimized: process.env.NODE_ENV === "development",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "storage.yandexcloud.net",
        pathname: "/**",
      },
    ],
  },
  async rewrites() {
    const base = apiOrigin.replace(/\/$/, "");
    return [
      {
        source: "/media/catalog/:path*",
        destination: `${base}/media/catalog/:path*`,
      },
    ];
  },
  async headers() {
    const security = buildSecurityHeaders();
    return [
      {
        source: "/media/catalog/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, immutable",
          },
        ],
      },
      {
        source: "/:path*",
        headers: security,
      },
    ];
  },
};

export default nextConfig;
