type CatalogSkeletonProps = {
  count?: number;
  mode?: "grid" | "list" | "text";
};

export function CatalogSkeleton({
  count = 8,
  mode = "grid",
}: CatalogSkeletonProps) {
  if (mode === "text" || mode === "list") {
    return (
      <div className="cat-results" aria-hidden data-testid="catalog-skeleton">
        <div className="cat-grid">
          {Array.from({ length: count }).map((_, i) => (
            <div
              key={i}
              className="cat-card cat-card--c7 sva-state-shimmer--neutral h-20 rounded-[14px]"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="cat-results" aria-hidden data-testid="catalog-skeleton">
      <div className="cat-grid">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="cat-card cat-card--c7">
            <div className="cat-card-shell sva-state-shimmer--neutral min-h-[18rem] rounded-[14px]" />
          </div>
        ))}
      </div>
    </div>
  );
}
