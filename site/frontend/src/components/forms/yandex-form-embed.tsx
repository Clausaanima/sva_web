import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";

import { yandexFormStandaloneUrl } from "@/lib/forms/yandex-forms";

type YandexFormEmbedProps = {
  embedUrl: string | null;
  iframeTitle: string;
  emptyMessage: ReactNode;
  testId: string;
  minHeightClassName?: string;
  /** Без рамки-плитки — для страниц авторизации */
  variant?: "panel" | "flat";
};

export function YandexFormEmbed({
  embedUrl,
  iframeTitle,
  emptyMessage,
  testId,
  minHeightClassName = "min-h-[min(70vh,640px)]",
  variant = "panel",
}: YandexFormEmbedProps) {
  const shellClass =
    variant === "flat"
      ? "overflow-hidden"
      : "sva-state-panel overflow-hidden rounded-[var(--radius-lg)]";
  const emptyClass =
    variant === "flat"
      ? "px-0 py-6 text-left"
      : "sva-state-panel rounded-[var(--radius-lg)] px-4 py-8 text-left";

  if (!embedUrl) {
    return (
      <div className={emptyClass} data-testid={`${testId}-empty`}>
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  const standaloneUrl = yandexFormStandaloneUrl(embedUrl);

  return (
    <>
      <div className={shellClass} data-testid={testId}>
        <iframe
          title={iframeTitle}
          src={embedUrl}
          className={`w-full border-0 bg-background ${minHeightClassName}`}
          loading="lazy"
        />
      </div>
      <p className="mt-3 text-left text-xs text-muted-foreground">
        <a
          href={standaloneUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 underline hover:text-foreground"
          data-testid={`${testId}-external`}
        >
          Открыть форму в новой вкладке
          <ExternalLink className="size-3" aria-hidden />
        </a>
      </p>
    </>
  );
}
