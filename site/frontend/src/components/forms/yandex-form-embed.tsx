import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";

import { yandexFormStandaloneUrl } from "@/lib/forms/yandex-forms";

type YandexFormEmbedProps = {
  embedUrl: string | null;
  iframeTitle: string;
  emptyMessage: ReactNode;
  testId: string;
  minHeightClassName?: string;
};

export function YandexFormEmbed({
  embedUrl,
  iframeTitle,
  emptyMessage,
  testId,
  minHeightClassName = "min-h-[min(70vh,640px)]",
}: YandexFormEmbedProps) {
  if (!embedUrl) {
    return (
      <div
        className="sva-state-panel rounded-[var(--radius-lg)] px-4 py-8 text-center"
        data-testid={`${testId}-empty`}
      >
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  const standaloneUrl = yandexFormStandaloneUrl(embedUrl);

  return (
    <>
      <div
        className="sva-state-panel overflow-hidden rounded-[var(--radius-lg)]"
        data-testid={testId}
      >
        <iframe
          title={iframeTitle}
          src={embedUrl}
          className={`w-full border-0 bg-background ${minHeightClassName}`}
          loading="lazy"
        />
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">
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
