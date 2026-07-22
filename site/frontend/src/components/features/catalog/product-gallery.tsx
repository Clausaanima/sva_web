"use client";

import { useEffect, useMemo, useState } from "react";

import {
  ProductImageLightbox,
  type GallerySlide,
} from "@/components/features/catalog/product-image-lightbox";
import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { ProductPromoBadges } from "@/components/features/catalog/product-promo-badges";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import { CATALOG_PHOTO_PLACEHOLDER, catalogImageSrc } from "@/lib/catalog/image-url";
import { useProductImages } from "@/lib/catalog/product-images-api";
import type { CatalogProduct } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type ProductGalleryProps = {
  product: CatalogProduct;
  scope: CatalogScope;
  className?: string;
};

function toSlide(src: string, label: string): GallerySlide {
  const resolved = catalogImageSrc(src) ?? src;
  return { id: resolved, label, src: resolved };
}

function buildSlides(
  product: CatalogProduct,
  images: ReturnType<typeof useProductImages>["data"],
): GallerySlide[] {
  if (images?.length) {
    return images.map((img, i) =>
      toSlide(img.image_path, `${product.name ?? "Товар"} — фото ${i + 1}`),
    );
  }
  if (product.image_url) {
    return [toSlide(product.image_url, product.name ?? "Товар")];
  }
  return [
    {
      id: "placeholder",
      label: product.name ?? "Товар",
      src: CATALOG_PHOTO_PLACEHOLDER,
    },
  ];
}

/** Герой: не менять URL при ответе /images, если уже показан main из карточки. */
function heroPhotoSrc(
  product: CatalogProduct,
  active: number,
  slides: GallerySlide[],
): string | undefined {
  if (active === 0 && product.image_url?.trim()) {
    return catalogImageSrc(product.image_url) ?? product.image_url;
  }
  return slides[active]?.src ?? catalogImageSrc(product.image_url) ?? undefined;
}

export function ProductGallery({ product, scope, className }: ProductGalleryProps) {
  const { data: images } = useProductImages(product.id);
  const slides = useMemo(
    () => buildSlides(product, images),
    [images, product.id, product.image_url, product.name],
  );

  const [active, setActive] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setActive(0);
  }, [product.id]);

  useEffect(() => {
    if (active >= slides.length) {
      setActive(0);
    }
  }, [active, slides.length]);

  const heroSrc = heroPhotoSrc(product, active, slides);
  const heroLabel = slides[active]?.label ?? product.name ?? "Товар";

  return (
    <div className={cn("bea-media", className)} data-gallery>
      <button
        type="button"
        className="hero-slot overflow-hidden"
        onClick={() => setLightboxOpen(true)}
        aria-label="Открыть галерею изображений"
      >
        <ProductPhoto
          src={heroSrc}
          alt={heroLabel}
          fit="contain"
          sizes="(max-width: 1024px) 92vw, 576px"
          priority
        />
        <ProductPromoBadges product={product} variant="default" />
        {scope === "transit" ? (
          <span className="absolute right-2 top-2 z-10 rounded-full border border-border bg-black/70 px-2 py-0.5 text-[11px] text-white">
            В пути
          </span>
        ) : null}
      </button>

      {slides.length > 1 ? (
        <div className="bea-thumbs" role="list" aria-label="Миниатюры">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="listitem"
              className={cn("thumb-btn relative overflow-hidden", i === active && "on")}
              data-thumb
              aria-label={s.label}
              aria-current={i === active}
              onClick={() => setActive(i)}
            >
              {s.src ? (
                <ProductPhoto src={s.src} alt="" sizes="72px" fit="cover" />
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
