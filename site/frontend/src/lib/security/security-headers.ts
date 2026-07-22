/** Response security headers for Next.js (phase 11.12). */

import {
  getYandexQualitySurveyFormUrl,
  getYandexRegistrationFormUrl,
} from "../forms/yandex-forms";

function apiConnectOrigins(): string[] {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  return [
    "'self'",
    fromEnv,
    "http://127.0.0.1:8000",
    "http://localhost:8000",
  ].filter((v): v is string => Boolean(v));
}

function imageOrigins(): string[] {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  return [
    "'self'",
    "data:",
    "blob:",
    "https://storage.yandexcloud.net",
    fromEnv,
    "http://127.0.0.1:8000",
    "http://localhost:8000",
  ].filter((v): v is string => Boolean(v));
}

function yandexFormFrameOrigins(): string[] {
  const origins = new Set<string>(["https://forms.yandex.ru"]);
  for (const url of [
    getYandexRegistrationFormUrl(),
    getYandexQualitySurveyFormUrl(),
  ]) {
    if (!url) {
      continue;
    }
    try {
      origins.add(new URL(url).origin);
    } catch {
      /* skip invalid env URL */
    }
  }
  return [...origins];
}

/** Embed: Яндекс.Карты (виджет склада / самовывоза). */
function yandexMapsFrameOrigins(): string[] {
  return ["https://yandex.ru", "https://yandex.com"];
}

function yandexMetrikaCspOrigins(): {
  script: string[];
  connect: string[];
  img: string[];
} {
  const raw = process.env.NEXT_PUBLIC_YM_COUNTER_ID?.trim();
  if (!raw || !/^\d+$/.test(raw)) {
    return { script: [], connect: [], img: [] };
  }
  return {
    script: ["https://mc.yandex.ru", "https://mc.yandex.com"],
    connect: ["https://mc.yandex.ru", "wss://mc.yandex.ru"],
    img: ["https://mc.yandex.ru", "https://mc.yandex.com"],
  };
}

export function buildSecurityHeaders(): { key: string; value: string }[] {
  const isDev = process.env.NODE_ENV === "development";
  const ym = yandexMetrikaCspOrigins();
  const scriptSrc = [
    isDev ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self' 'unsafe-inline'",
    ...ym.script,
  ].join(" ");
  const connectSrc = [...new Set([...apiConnectOrigins(), ...ym.connect])].join(" ");
  const imgSrc = [...new Set([...imageOrigins(), ...ym.img])].join(" ");
  const frameSrc = [
    "'self'",
    ...yandexFormFrameOrigins(),
    ...yandexMapsFrameOrigins(),
  ].join(" ");

  return [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-DNS-Prefetch-Control", value: "on" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=()",
    },
    {
      key: "Content-Security-Policy",
      value: [
        "default-src 'self'",
        `script-src ${scriptSrc}`,
        "style-src 'self' 'unsafe-inline'",
        "img-src " + imgSrc,
        "font-src 'self' data:",
        `connect-src ${connectSrc}`,
        `frame-src ${frameSrc}`,
        "object-src 'none'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; "),
    },
  ];
}
