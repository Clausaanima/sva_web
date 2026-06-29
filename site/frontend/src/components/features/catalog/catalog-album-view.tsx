"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { ProductCard } from "@/components/features/catalog/product-card";
import { Button } from "@/components/ui/button";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import {
  CATALOG_ALBUM_PAGE_SIZE,
  catalogPageCount,
} from "@/lib/catalog/pagination";
import type { CatalogProduct } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type CatalogAlbumViewProps = {
  products: CatalogProduct[];
  scope: CatalogScope;
  page: number;
  total: number;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
  className?: string;
};

export function CatalogAlbumView({
  products,
  scope,
  page,
  total,
  onPageChange,
  isLoading = false,
  className,
}: CatalogAlbumViewProps) {
  const pageCount = catalogPageCount(total, CATALOG_ALBUM_PAGE_SIZE);
  const canPrev = page > 1;
  const canNext = page < pageCount;
  const showNav = total > 0;
  const from = total > 0 ? (page - 1) * CATALOG_ALBUM_PAGE_SIZE + 1 : 0;
  const to = Math.min(page * CATALOG_ALBUM_PAGE_SIZE, total);

  return (
    <div className={cn("space-y-2", className)}>
      <div
        className={cn(
          "catalog-album-shell grid min-h-0 w-full items-stretch gap-2",
          showNav ? "grid-cols-[auto_minmax(0,1fr)_auto]" : "grid-cols-1",
        )}
        data-testid="catalog-album"
        aria-busy={isLoading}
      >
        {showNav ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="catalog-album-nav catalog-album-nav-prev relative z-20 shrink-0 self-center"
            aria-label="Предыдущая страница"
            data-testid="catalog-album-prev"
            disabled={!canPrev || isLoading}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Button>
        ) : null}

        <div
          className={cn(
            "catalog-album-track relative min-h-0 min-w-0",
            isLoading && "pointer-events-none opacity-70",
          )}
        >
          {products.map((product) => (
            <div
              key={product.id}
              data-album-card
              className="catalog-album-slide min-h-0 min-w-0"
            >
              <ProductCard product={product} scope={scope} layout="album" />
            </div>
          ))}
        </div>

        {showNav ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="catalog-album-nav catalog-album-nav-next relative z-20 shrink-0 self-center"
            aria-label="Следующая страница"
            data-testid="catalog-album-next"
            disabled={!canNext || isLoading}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight className="size-5" aria-hidden />
          </Button>
        ) : null}
      </div>

      {showNav && pageCount > 1 ? (
        <p
          className="text-center text-xs text-muted-foreground tabular-nums"
          aria-live="polite"
        >
          {from}–{to} из {total} · страница {page} / {pageCount}
        </p>
      ) : null}
    </div>
  );
}
