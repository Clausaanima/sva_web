"use client";

import { useMemo, useState } from "react";
import { ZoomIn } from "lucide-react";

import { ProductImageLightbox, type GallerySlide } from "@/components/features/catalog/product-image-lightbox";
import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { ProductPromoBadges } from "@/components/features/catalog/product-promo-badges";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import { catalogImageSrc } from "@/lib/catalog/image-url";
import { useProductImages } from "@/lib/catalog/product-images-api";
import type { CatalogProduct } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type ProductGalleryProps = {
  product: CatalogProduct;
  scope: CatalogScope;
  className?: string;
};

export function ProductGallery({ product, scope, className }: ProductGalleryProps) {
  const { data: images } = useProductImages(product.id);
  const slides: GallerySlide[] = useMemo(() => {
    if (images?.length) {
      return images.map((img, i) => ({
        id: img.image_path,
        label: `${product.name ?? "Товар"} — фото ${i + 1}`,
        src: catalogImageSrc(img.image_path),
      }));
    }
    if (product.image_url) {
      return [
        {
          id: product.image_url,
          label: product.name ?? "Товар",
          src: catalogImageSrc(product.image_url),
        },
      ];
    }
    return [{ id: "placeholder", label: product.name ?? "Товар" }];
  }, [images, product.image_url, product.name]);

  const [active, setActive] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const slide = slides[active] ?? slides[0];

  return (
    <div className={cn("flex min-h-0 w-full flex-col gap-2", className)}>
      <button
        type="button"
        className="pdp-gallery-main group relative mx-auto block w-full max-w-[min(100%,36rem)] overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface text-left lg:mx-0"
        onClick={() => setLightboxOpen(true)}
        aria-label="Открыть галерею изображений"
      >
        <div className="relative aspect-[4/3] w-full">
          <ProductPhoto
            src={"src" in slide ? slide.src : null}
            alt={slide.label}
            fit="contain"
            sizes="(max-width: 1024px) 92vw, 576px"
            priority
          />
        </div>
        <ProductPromoBadges product={product} />
        {scope === "transit" ? (
          <span className="absolute right-2 top-2 z-10 rounded-sm border border-border bg-background/90 px-2 py-0.5 text-xs">
            В пути
          </span>
        ) : null}
        <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-sm border border-border bg-background/90 px-2 py-1 text-xs opacity-0 transition-opacity group-hover:opacity-100">
          <ZoomIn className="size-3.5" aria-hidden />
          Увеличить
        </span>
      </button>

      {slides.length > 1 ? (
        <div
          className="mx-auto flex w-full max-w-[min(100%,36rem)] shrink-0 gap-2 lg:mx-0"
          role="list"
          aria-label="Миниатюры"
        >
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="listitem"
              className={cn(
                "relative aspect-[4/3] h-14 w-[4.75rem] shrink-0 overflow-hidden rounded-md border bg-surface transition-colors",
                i === active ? "border-foreground" : "border-border hover:border-foreground/50",
              )}
              aria-label={s.label}
              aria-current={i === active}
              onClick={() => setActive(i)}
            >
              {"src" in s && s.src ? (
                <ProductPhoto src={s.src} alt="" sizes="76px" fit="cover" />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      <ProductImageLightbox
        open={lightboxOpen}
        slides={slides}
        index={active}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setActive}
      />
    </div>
  );
}
