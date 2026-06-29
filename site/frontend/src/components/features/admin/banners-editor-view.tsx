"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ExternalLink, GripVertical, Plus, Trash2 } from "lucide-react";
import { z } from "zod";

import { AdminConfirmDialog } from "@/components/features/admin/admin-confirm-dialog";
import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AdminBanner } from "@/lib/admin/content/api";
import { ADMIN_FIELD_CLASS } from "@/lib/admin/content/product-schema";
import {
  useContentBanners,
  useCreateContentBanner,
  useDeleteContentBanner,
  useUpdateContentBanner,
} from "@/lib/admin/content/queries";
import { bannerImageSrc } from "@/lib/banners/fetch-banners";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const bannerSchema = z.object({
  title: z.string().trim().min(1, "Введите заголовок").max(200),
  subtitle: z.string().max(500),
  image_url: z.string().trim().min(1, "Укажите URL изображения").max(500),
  link_url: z.string().max(500),
  is_active: z.boolean(),
  valid_from: z.string(),
  valid_to: z.string(),
});

type BannerForm = z.infer<typeof bannerSchema>;

function emptyForm(): BannerForm {
  return {
    title: "",
    subtitle: "",
    image_url: "/brand/sva-10.svg",
    link_url: "/catalog",
    is_active: true,
    valid_from: "",
    valid_to: "",
  };
}

function bannerToForm(b: AdminBanner): BannerForm {
  return {
    title: b.title,
    subtitle: b.subtitle ?? "",
    image_url: b.image_url,
    link_url: b.link_url ?? "",
    is_active: b.is_active,
    valid_from: b.valid_from ? b.valid_from.slice(0, 16) : "",
    valid_to: b.valid_to ? b.valid_to.slice(0, 16) : "",
  };
}

function formToBody(form: BannerForm) {
  return {
    title: form.title,
    subtitle: form.subtitle || undefined,
    image_url: form.image_url,
    link_url: form.link_url || undefined,
    is_active: form.is_active,
    valid_from: form.valid_from ? new Date(form.valid_from).toISOString() : null,
    valid_to: form.valid_to ? new Date(form.valid_to).toISOString() : null,
  };
}

function reorderList(items: AdminBanner[], dragId: string, targetId: string) {
  const list = [...items];
  const from = list.findIndex((b) => b.id === dragId);
  const to = list.findIndex((b) => b.id === targetId);
  if (from < 0 || to < 0 || from === to) return items;
  const [moved] = list.splice(from, 1);
  list.splice(to, 0, moved);
  return list;
}

export function BannersEditorView() {
  const { data: banners = [], isLoading, isError } = useContentBanners();
  const createMutation = useCreateContentBanner();
  const updateMutation = useUpdateContentBanner();
  const deleteMutation = useDeleteContentBanner();

  const sorted = useMemo(
    () => [...banners].sort((a, b) => a.sort_order - b.sort_order),
    [banners],
  );

  const [dragId, setDragId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState<BannerForm>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminBanner | null>(null);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const previewItems = sorted.filter((b) => b.is_active).slice(0, 3);

  function openNew() {
    setIsNew(true);
    setSelectedId(null);
    setForm(emptyForm());
    setError(null);
    setSaved(false);
  }

  function openEdit(banner: AdminBanner) {
    setIsNew(false);
    setSelectedId(banner.id);
    setForm(bannerToForm(banner));
    setError(null);
    setSaved(false);
  }

  async function save() {
    setError(null);
    const parsed = bannerSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Проверьте поля");
      return;
    }
    const body = formToBody(parsed.data);
    try {
      if (isNew) {
        const maxOrder = sorted.reduce((m, b) => Math.max(m, b.sort_order), -1);
        await createMutation.mutateAsync({ ...body, sort_order: maxOrder + 1 });
        setIsNew(false);
        setForm(emptyForm());
      } else if (selectedId) {
        await updateMutation.mutateAsync({ bannerId: selectedId, body });
      }
      setSaved(true);
    } catch (e) {
      setError(
        e instanceof ApiError ? e.body.message ?? e.message : "Не удалось сохранить",
      );
    }
  }

  function requestSave() {
    const prev = selectedId ? sorted.find((b) => b.id === selectedId) : null;
    if (prev && !form.is_active && prev.is_active) {
      setDeactivateOpen(true);
      return;
    }
    void save();
  }

  async function applyReorder(draggedId: string, targetId: string) {
    const next = reorderList(sorted, draggedId, targetId);
    for (let i = 0; i < next.length; i++) {
      if (next[i].sort_order !== i) {
        await updateMutation.mutateAsync({
          bannerId: next[i].id,
          body: { sort_order: i },
        });
      }
    }
    setDragId(null);
  }

  const editing = isNew || selectedId !== null;
  const previewSrc = bannerImageSrc(form.image_url);

  return (
    <div className="space-y-6" data-testid="admin-banners-editor">
      <AdminPageHeader
        title="Баннеры главной"
        description="Карточки в блоке «Главное» на главной странице."
        actions={
          <Link
            href="/"
            target="_blank"
            className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}
          >
            <ExternalLink className="size-4" aria-hidden />
            Открыть главную
          </Link>
        }
      />

      <AdminHowTo>
        <p>
          До трёх активных баннеров показываются на главной. Укажите путь к
          изображению в <code className="text-xs">public/</code> (например{" "}
          <code className="text-xs">/brand/sva-10.svg</code>) или полный URL.
          Период показа — по полям «с» / «по».
        </p>
      </AdminHowTo>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          Превью на главной
        </h2>
        {previewItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">Нет активных баннеров</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-3">
            {previewItems.map((b) => (
              <li
                key={b.id}
                className="overflow-hidden rounded-xl border border-border bg-card"
              >
                {bannerImageSrc(b.image_url) ? (
                  <div className="relative aspect-[16/9] bg-muted/30">
                    <Image
                      src={bannerImageSrc(b.image_url)!}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="200px"
                    />
                  </div>
                ) : null}
                <div className="p-3 text-sm">
                  <p className="font-medium">{b.title}</p>
                  {b.subtitle ? (
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      {b.subtitle}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex justify-end">
        <Button type="button" onClick={openNew}>
          <Plus className="size-4" aria-hidden />
          Добавить баннер
        </Button>
      </div>

      {isError ? (
        <p className="text-sm text-destructive">Не удалось загрузить баннеры.</p>
      ) : null}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="w-10 p-2" />
                <th className="p-2">Заголовок</th>
                <th className="p-2">Ссылка</th>
                <th className="p-2">Активен</th>
                <th className="w-12 p-2" />
              </tr>
            </thead>
            <tbody>
              {sorted.map((banner) => (
                <tr
                  key={banner.id}
                  data-testid="admin-banner-row"
                  draggable
                  onDragStart={() => setDragId(banner.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => void applyReorder(dragId!, banner.id)}
                  className={cn(
                    "border-t border-border",
                    !banner.is_active && "bg-muted/30",
                    selectedId === banner.id && "bg-primary/5",
                  )}
                >
                  <td className="p-2 text-muted-foreground">
                    <GripVertical className="size-4 cursor-grab" />
                  </td>
                  <td className="p-2">
                    <button
                      type="button"
                      className="text-left font-medium hover:underline"
                      onClick={() => openEdit(banner)}
                    >
                      {banner.title}
                    </button>
                  </td>
                  <td className="p-2 text-muted-foreground truncate max-w-[12rem]">
                    {banner.link_url ?? "—"}
                  </td>
                  <td className="p-2">{banner.is_active ? "да" : "нет"}</td>
                  <td className="p-2">
                    <button
                      type="button"
                      className="rounded p-1 text-muted-foreground hover:text-destructive"
                      aria-label="Удалить"
                      onClick={() => setDeleteTarget(banner)}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing ? (
        <section className="space-y-4 rounded-xl border border-border p-4">
          <h3 className="font-medium">{isNew ? "Новый баннер" : "Редактирование"}</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 md:col-span-2">
              <span className="text-sm font-medium">Заголовок</span>
              <input
                className={ADMIN_FIELD_CLASS}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="text-sm font-medium">Подзаголовок</span>
              <textarea
                className={cn(ADMIN_FIELD_CLASS, "min-h-[80px] py-2")}
                value={form.subtitle}
                onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="text-sm font-medium">URL изображения</span>
              <input
                className={ADMIN_FIELD_CLASS}
                value={form.image_url}
                onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="text-sm font-medium">Ссылка</span>
              <input
                className={ADMIN_FIELD_CLASS}
                value={form.link_url}
                onChange={(e) => setForm((f) => ({ ...f, link_url: e.target.value }))}
              />
            </label>
            <label className="space-y-1">
              <span className="text-sm font-medium">Показывать с</span>
              <input
                type="datetime-local"
                className={ADMIN_FIELD_CLASS}
                value={form.valid_from}
                onChange={(e) => setForm((f) => ({ ...f, valid_from: e.target.value }))}
              />
            </label>
            <label className="space-y-1">
              <span className="text-sm font-medium">Показывать по</span>
              <input
                type="datetime-local"
                className={ADMIN_FIELD_CLASS}
                value={form.valid_to}
                onChange={(e) => setForm((f) => ({ ...f, valid_to: e.target.value }))}
              />
            </label>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm((f) => ({ ...f, is_active: e.target.checked }))
                }
              />
              Активен
            </label>
          </div>

          {previewSrc ? (
            <div className="relative mx-auto aspect-[16/9] max-w-sm overflow-hidden rounded-lg border border-border">
              <Image src={previewSrc} alt="" fill className="object-cover" sizes="320px" />
            </div>
          ) : null}

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {saved ? (
            <p className="text-sm text-primary">
              Сохранено.{" "}
              <Link href="/" className="underline" target="_blank">
                Проверить на главной
              </Link>
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={requestSave}>
              Сохранить
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsNew(false);
                setSelectedId(null);
              }}
            >
              Отмена
            </Button>
          </div>
        </section>
      ) : null}

      <AdminConfirmDialog
        open={deactivateOpen}
        title="Деактивировать баннер?"
        description="Баннер сразу пропадёт с главной страницы."
        confirmLabel="Сохранить"
        onCancel={() => setDeactivateOpen(false)}
        onConfirm={() => {
          setDeactivateOpen(false);
          void save();
        }}
      />

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить баннер?"
        description="Запись будет удалена безвозвратно."
        confirmLabel="Удалить"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteMutation.mutate(deleteTarget.id, {
            onSettled: () => setDeleteTarget(null),
          });
        }}
      />
    </div>
  );
}
