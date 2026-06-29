export function CatalogSkeleton({
  count = 8,
  mode = "grid",
}: {
  count?: number;
  mode?: "grid" | "album";
}) {
  if (mode === "album") {
    return (
      <div
        className="catalog-album-shell grid grid-cols-[auto_minmax(0,1fr)_auto] items-stretch gap-2"
        aria-hidden
      >
        <div className="size-11 shrink-0 self-center sva-state-shimmer rounded-full" />
        <div className="catalog-album-track min-h-0">
          {Array.from({ length: Math.min(count, 3) }).map((_, i) => (
            <article
              key={i}
              className="catalog-album-slide catalog-card flex h-full min-h-0 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border"
            >
              <div className="min-h-0 flex-1 sva-state-shimmer" />
              <div className="space-y-2 p-3">
                <div className="h-5 w-2/3 sva-state-shimmer rounded" />
                <div className="h-9 w-full sva-state-shimmer rounded" />
              </div>
            </article>
          ))}
        </div>
        <div className="size-11 shrink-0 self-center sva-state-shimmer rounded-full" />
      </div>
    );
  }

  return (
    <div className="catalog-grid-viewport sva-scrollbar sva-scrollbar--catalog w-full" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <article
          key={i}
          className="catalog-card catalog-card--grid flex h-full min-h-0 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border"
        >
          <div className="photo-wrap min-h-0 flex-[3] sva-state-shimmer" />
          <div className="card-content flex flex-1 flex-col gap-1 p-2.5">
            <div className="h-3 w-2/3 sva-state-shimmer rounded" />
            <div className="h-8 w-full sva-state-shimmer rounded" />
          </div>
        </article>
      ))}
    </div>
  );
}
