"use client";

import { useCallback, useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { catalogImageSrc } from "@/lib/catalog/image-url";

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
  const imageSrc = slide?.src ? catalogImageSrc(slide.src) ?? slide.src : undefined;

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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black"
      role="dialog"
      aria-modal="true"
      aria-label="Галерея товара"
      onClick={onClose}
    >
      <button
        type="button"
        className="absolute right-4 top-4 z-20 inline-flex size-10 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white"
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
            className="absolute left-3 top-1/2 z-20 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white"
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
            className="absolute right-3 top-1/2 z-20 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white"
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
        className="flex max-h-full max-w-full flex-col items-center justify-center gap-3 px-3 py-14"
        onClick={(e) => e.stopPropagation()}
      >
        {imageSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageSrc}
            alt={slide.label}
            className="max-h-[calc(100vh-7rem)] max-w-[min(96vw,1200px)] object-contain"
          />
        ) : null}
        <p className="text-xs text-white/65">
          {slide.label} · {index + 1} / {total}
        </p>
      </div>
    </div>
  );
}
