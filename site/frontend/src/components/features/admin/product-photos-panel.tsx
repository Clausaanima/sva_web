"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Camera, Star, Trash2 } from "lucide-react";

import { AdminConfirmDialog } from "@/components/features/admin/admin-confirm-dialog";
import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { Button } from "@/components/ui/button";
import type { AdminProductImage } from "@/lib/admin/content/api";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_PRODUCT_IMAGE_BYTES,
  MAX_PRODUCT_IMAGES,
} from "@/lib/admin/content/product-schema";
import {
  useContentProductImages,
  useDeleteContentProductImage,
  useReorderContentProductImages,
  useSetMainContentProductImage,
  useUploadContentProductImage,
} from "@/lib/admin/content/queries";
import { catalogImageSrc } from "@/lib/catalog/image-url";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type ProductPhotosPanelProps = {
  productId: string;
  productName: string;
};

async function readImageSize(
  file: File,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Не удалось прочитать изображение"));
    };
    img.src = url;
  });
}

function sortImages(images: AdminProductImage[]): AdminProductImage[] {
  return [...images].sort((a, b) => a.sort_order - b.sort_order);
}

export function ProductPhotosPanel({
  productId,
  productName,
}: ProductPhotosPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [lightboxPath, setLightboxPath] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminProductImage | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lowResWarning, setLowResWarning] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const { data: images = [], isLoading } = useContentProductImages(productId);
  const uploadMutation = useUploadContentProductImage(productId);
  const reorderMutation = useReorderContentProductImages(productId);
  const setMainMutation = useSetMainContentProductImage(productId);
  const deleteMutation = useDeleteContentProductImage(productId);

  const sorted = useMemo(() => sortImages(images), [images]);
  const mainImage = sorted.find((i) => i.is_main) ?? sorted[0];
  const mainSrc = mainImage ? catalogImageSrc(mainImage.image_path) : null;

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      setUploadError(null);
      setLowResWarning(null);
      const list = Array.from(files);
      if (sorted.length + list.length > MAX_PRODUCT_IMAGES) {
        setUploadError(`Не более ${MAX_PRODUCT_IMAGES} фото на товар`);
        return;
      }

      setIsUploading(true);
      try {
        for (const file of list) {
          if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
            throw new Error("Допустимы JPG, PNG и WebP");
          }
          if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
            throw new Error("Сожмите изображение или выберите другой файл (макс. 5 МБ)");
          }
          try {
            const { width, height } = await readImageSize(file);
            const shortSide = Math.min(width, height);
            if (shortSide < 800) {
              setLowResWarning(
                "Рекомендуем минимум 800×800 для чёткости на Retina.",
              );
            }
          } catch {
            /* ignore dimension read errors */
          }
          await uploadMutation.mutateAsync(file);
        }
      } catch (e) {
        const message =
          e instanceof ApiError
            ? e.body.message ?? e.message
            : e instanceof Error
              ? e.message
              : "Не удалось загрузить фото";
        setUploadError(message);
      } finally {
        setIsUploading(false);
      }
    },
    [sorted.length, uploadMutation],
  );

  function onDrop(event: React.DragEvent) {
    event.preventDefault();
    if (event.dataTransfer.files.length > 0) {
      void processFiles(event.dataTransfer.files);
    }
  }

  function onReorder(targetId: string) {
    if (!dragId || dragId === targetId) {
      return;
    }
    const ids = sorted.map((i) => i.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) {
      return;
    }
    const next = [...ids];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    reorderMutation.mutate(next);
    setDragId(null);
  }

  return (
    <div className="space-y-6" data-testid="admin-product-photos">
      <AdminHowTo title="Как загружать фото">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Загрузите от 1 до 12 фото (JPG, PNG, WebP, макс. 5 МБ).</li>
          <li>Фото с меткой «Главное» показывается в каталоге.</li>
          <li>Перетащите миниатюры для порядка в галерее на странице товара.</li>
          <li>На телефоне можно снять фото кнопкой «С камеры».</li>
        </ol>
      </AdminHowTo>

      {sorted.length === 0 ? (
        <p
          className="rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200"
          role="alert"
        >
          В каталоге показывается заглушка. Загрузите хотя бы одно фото.
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border p-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Превью каталога
          </p>
          <div className="relative mx-auto aspect-square w-full max-w-[200px] overflow-hidden rounded-lg border border-border">
            <ProductPhoto src={mainSrc} alt={productName} sizes="200px" />
          </div>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Превью карточки товара
          </p>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[200px] overflow-hidden rounded-lg border border-border">
            <ProductPhoto src={mainSrc} alt={productName} sizes="200px" fit="contain" />
          </div>
        </div>
      </div>

      <div
        className={cn(
          "rounded-xl border-2 border-dashed border-border p-6 text-center transition-colors",
          "hover:border-primary/50 hover:bg-muted/20",
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
      >
        <p className="text-sm text-muted-foreground">
          Перетащите файлы сюда или выберите с диска
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isUploading || sorted.length >= MAX_PRODUCT_IMAGES}
            onClick={() => fileInputRef.current?.click()}
          >
            Выбрать файлы
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isUploading || sorted.length >= MAX_PRODUCT_IMAGES}
            onClick={() => cameraInputRef.current?.click()}
          >
            <Camera className="size-4" aria-hidden />
            С камеры
          </Button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) {
              void processFiles(e.target.files);
            }
            e.target.value = "";
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) {
              void processFiles(e.target.files);
            }
            e.target.value = "";
          }}
        />
      </div>

      {uploadError ? (
        <p className="text-sm text-destructive" role="alert">
          {uploadError}
        </p>
      ) : null}
      {lowResWarning ? (
        <p className="text-sm text-amber-700 dark:text-amber-400" role="status">
          {lowResWarning}
        </p>
      ) : null}
      {isUploading ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Загрузка фото…</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {sorted.map((image) => (
            <div
              key={image.id}
              draggable
              onDragStart={() => setDragId(image.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onReorder(image.id)}
              className={cn(
                "group relative w-24 shrink-0 rounded-lg border border-border bg-muted/20 p-1",
                dragId === image.id && "opacity-50",
              )}
            >
              <button
                type="button"
                className="relative block aspect-square w-full overflow-hidden rounded-md"
                onClick={() => setLightboxPath(image.image_path)}
                aria-label="Открыть фото"
              >
                <ProductPhoto
                  src={image.image_path}
                  alt=""
                  sizes="96px"
                  className="rounded-md"
                />
              </button>
              <div className="mt-1 flex items-center justify-between gap-1">
                <button
                  type="button"
                  className={cn(
                    "rounded p-1 text-muted-foreground hover:bg-muted",
                    image.is_main && "text-amber-600",
                  )}
                  title="Сделать главным"
                  aria-label="Сделать главным"
                  onClick={() => setMainMutation.mutate(image.id)}
                >
                  <Star className="size-4" fill={image.is_main ? "currentColor" : "none"} />
                </button>
                <button
                  type="button"
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                  title="Удалить"
                  aria-label="Удалить фото"
                  onClick={() => setDeleteTarget(image)}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <details className="rounded-lg border border-border px-4 py-3 text-sm text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">
          Для IT
        </summary>
        <p className="mt-2">
          Путь: <code>/catalog/&#123;product_id&#125;/&#123;sort&#125;.jpg</code>.
          После загрузки инвалидируется Redis <code>catalog:facets:*</code>.
        </p>
      </details>

      {lightboxPath ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <button
            type="button"
            className="absolute inset-0"
            aria-label="Закрыть"
            onClick={() => setLightboxPath(null)}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={catalogImageSrc(lightboxPath)}
            alt=""
            className="relative z-10 max-h-[90vh] max-w-full rounded-lg object-contain"
          />
        </div>
      ) : null}

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить фото?"
        description={
          deleteTarget && sorted.length === 1
            ? "Фото исчезнет с сайта. Карточка будет с плейсхолдером. Отменить нельзя."
            : "Фото исчезнет с сайта. Отменить нельзя."
        }
        confirmLabel="Удалить"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget.id, {
              onSettled: () => setDeleteTarget(null),
            });
          }
        }}
      />
    </div>
  );
}
