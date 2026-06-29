import { catalogImageSrc } from "@/lib/catalog/image-url";

export type RemoveBgProgress = {
  done: number;
  total: number;
  label?: string;
};

function resolveAbsoluteImageUrl(path: string | null | undefined): string | null {
  const src = catalogImageSrc(path);
  if (!src) return null;
  if (src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }
  if (typeof window === "undefined") return null;
  return `${window.location.origin}${src.startsWith("/") ? src : `/${src}`}`;
}

/**
 * Локальный AI в браузере (@imgly/background-removal).
 * При первом запуске скачивает ONNX-модель (~25–40 МБ) в кэш браузера на ваш ПК.
 */
export async function removeBackgroundLocal(
  imagePath: string | null | undefined,
  onProgress?: (p: RemoveBgProgress) => void,
): Promise<string | null> {
  const url = resolveAbsoluteImageUrl(imagePath);
  if (!url) return null;

  onProgress?.({ done: 0, total: 1, label: "Загрузка модели…" });

  const { removeBackground } = await import("@imgly/background-removal");

  const blob = await removeBackground(url, {
    progress: (key, current, total) => {
      if (total > 0) {
        onProgress?.({
          done: current,
          total,
          label: key === "compute:inference" ? "Обработка…" : "Подготовка…",
        });
      }
    },
  });

  return URL.createObjectURL(blob);
}

export function revokeCutoutUrl(url: string | null | undefined): void {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}
