import { getApiBaseUrl } from "@/lib/api/env";

/** Путь из БД → URL для <Image src>. */
export function catalogImageSrc(path: string | null | undefined): string | undefined {
  if (!path?.trim()) {
    return undefined;
  }
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  if (path.startsWith("/catalog/")) {
    return path;
  }
  if (path.startsWith("/media/catalog/")) {
    return `${getApiBaseUrl()}${path}`;
  }
  return path.startsWith("/") ? path : `/${path}`;
}
