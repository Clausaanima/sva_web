import type { NextConfig } from "next";

import { buildSecurityHeaders } from "./src/lib/security/security-headers";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    // Сотни /catalog/*.jpg в dev — оптимизатор Next сильно тормозит UI.
    unoptimized: process.env.NODE_ENV === "development",
  },
  async headers() {
    const security = buildSecurityHeaders();
    return [
      {
        source: "/:path*",
        headers: security,
      },
    ];
  },
};

export default nextConfig;
