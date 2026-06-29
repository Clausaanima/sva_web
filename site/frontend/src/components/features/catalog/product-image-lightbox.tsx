"use client";

import { useCallback, useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { ProductPhoto } from "@/components/features/catalog/product-photo";

export type GallerySlide = {
  id: string;
  label: string;
  src?: string;
};

type ProductImageLightboxProps = {
  open: boolean;
  slides: GallerySlide[];
  index: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
};

export function ProductImageLightbox({
  open,
  slides,
  index,
  onClose,
  onIndexChange,
}: ProductImageLightboxProps) {
  const total = slides.length;
  const slide = slides[index];

  const go = useCallback(
    (delta: number) => {
      if (total <= 0) {
        return;
      }
      onIndexChange((index + delta + total) % total);
    },
    [index, onIndexChange, total],
  );

  useEffect(() => {
    if (!open) {
      return;
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
      if (e.key === "ArrowLeft") {
        go(-1);
      }
      if (e.key === "ArrowRight") {
        go(1);
      }
    }
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, go]);

  if (!open || !slide) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Галерея товара"
      onClick={onClose}
    >
      <button
        type="button"
        className="absolute right-4 top-4 inline-flex size-10 items-center justify-center rounded-full border border-muted-foreground/60 bg-surface text-foreground"
        aria-label="Закрыть галерею"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <X className="size-5" aria-hidden />
      </button>

      {total > 1 ? (
        <>
          <button
            type="button"
            className="absolute left-3 top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-muted-foreground/60 bg-surface/90"
            aria-label="Предыдущее фото"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
          >
            <ChevronLeft className="size-6" aria-hidden />
          </button>
          <button
            type="button"
            className="absolute right-3 top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-muted-foreground/60 bg-surface/90"
            aria-label="Следующее фото"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
          >
            <ChevronRight className="size-6" aria-hidden />
          </button>
        </>
      ) : null}

      <div
        className="flex max-h-[85vh] w-full max-w-3xl flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="relative aspect-[4/3] w-full max-h-[min(72vh,40rem)] overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface"
          role="img"
          aria-label={slide.label}
        >
          <ProductPhoto
            src={slide.src}
            alt={slide.label}
            fit="contain"
            sizes="(max-width: 768px) 92vw, 768px"
            priority
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {slide.label} · {index + 1} / {total}
        </p>
      </div>
    </div>
  );
}
