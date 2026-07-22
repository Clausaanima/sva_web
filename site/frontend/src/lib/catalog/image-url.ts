/** Плейсхолдер каталога при отсутствии или ошибке загрузки фото. */
export const CATALOG_PHOTO_PLACEHOLDER = "/brand/catalog-photo-placeholder.png";

const CATALOG_PATH_IN_URL = /\/catalog\/[0-9a-f-]{36}\/\d{3}\.(jpg|jpeg|png|webp)/i;

/** Извлекает `/catalog/{uuid}/NNN.ext` из абсолютного CDN URL. */
function catalogPathFromAbsoluteUrl(raw: string): string | undefined {
  try {
    const url = new URL(raw);
    if (!url.hostname.includes("storage.yandexcloud.net")) {
      return undefined;
    }
    const match = url.pathname.match(CATALOG_PATH_IN_URL);
    if (!match) {
      return undefined;
    }
    const idx = url.pathname.indexOf(match[0]);
    return url.pathname.slice(idx);
  } catch {
    return undefined;
  }
}

/** Путь из БД → URL для <img>. Локальные `/catalog/...` — через прокси; S3/CDN — напрямую. */
export function catalogImageSrc(path: string | null | undefined): string | undefined {
  if (!path?.trim()) {
    return undefined;
  }
  const raw = path.trim();
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    // Prod: фото в Object Storage — не проксируем через /media/catalog (на VPS файлов нет).
    if (raw.includes("storage.yandexcloud.net")) {
      return raw;
    }
    const catalogPath = catalogPathFromAbsoluteUrl(raw);
    if (catalogPath) {
      return catalogImageSrc(catalogPath);
    }
    return raw;
  }
  if (raw.startsWith("/brand/") || raw === CATALOG_PHOTO_PLACEHOLDER) {
    return raw;
  }

  const inner = raw
    .replace(/^\/catalog\//, "")
    .replace(/^\/media\/catalog\//, "")
    .replace(/^\//, "");

  if (!inner) {
    return undefined;
  }

  return `/media/catalog/${inner}`;
}
