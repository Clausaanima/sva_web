"use client";

import { ProductPhoto } from "@/components/features/catalog/product-photo";
import type { FittingRoomItem } from "@/lib/fitting-room/types";
import { cn } from "@/lib/utils";

type Props = {
  items: FittingRoomItem[];
};

export function FittingRoomStage({ items }: Props) {
  const sorted = [...items].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      className="fitting-stage fitting-stage-surface relative min-h-[280px] overflow-hidden rounded-[var(--radius-lg)] border border-border sm:min-h-[360px]"
      data-testid="fitting-room-stage"
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[color-mix(in_srgb,var(--muted)_50%,transparent)] to-transparent" />
      {sorted.length === 0 ? (
        <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-muted-foreground">
          Добавьте цветы слева — они появятся здесь рядом, как на столе флориста.
        </p>
      ) : (
        <div className="absolute inset-x-2 bottom-6 flex items-end justify-center gap-0 sm:inset-x-6 sm:gap-1">
          {sorted.map((item, index) => {
            const widthPct = 28 + item.scale * 14;
            const lift = index * 4;
            return (
              <div
                key={item.id}
                className={cn(
                  "relative shrink-0 transition-transform",
                  index > 0 && "-ml-[12%] sm:-ml-[8%]",
                )}
                style={{
                  width: `${widthPct}%`,
                  maxWidth: "200px",
                  zIndex: item.zIndex,
                  transform: `translateY(-${lift}px) scale(${item.scale})`,
                }}
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-border/60 bg-background/80 shadow-md">
                  <ProductPhoto
                    src={item.cutoutUrl ?? item.imageUrl}
                    alt={item.productName}
                    fit="contain"
                    sizes="200px"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
