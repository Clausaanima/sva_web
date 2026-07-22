"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExternalLink, GripVertical, Plus, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { AdminConfirmDialog } from "@/components/features/admin/admin-confirm-dialog";
import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminImageUploadField } from "@/components/features/admin/admin-image-upload-field";
import { AdminLinkPickerField } from "@/components/features/admin/admin-link-picker-field";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { AdminSplitLayout } from "@/components/features/admin/admin-split-layout";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AdminBanner } from "@/lib/admin/content/api";
import { bulkUpdateContentBanners } from "@/lib/admin/content/api";
import { ADMIN_FIELD_CLASS } from "@/lib/admin/content/product-schema";
import {
  useContentBanners,
  useCreateContentBanner,
  useDeleteContentBanner,
  useUpdateContentBanner,
} from "@/lib/admin/content/queries";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const bannerSchema = z.object({
  title: z.string().trim().min(1, "Введите заголовок").max(200),
  subtitle: z.string().max(500),
  image_url: z.string().trim().min(1, "Загрузите изображение").max(500),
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
    image_url: "",
    link_url: "",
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
  const queryClient = useQueryClient();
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
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const allChecked =
    sorted.length > 0 && sorted.every((b) => checkedIds.has(b.id));

  function toggleCheck(id: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function runBulk(is_active: boolean) {
    const ids = [...checkedIds];
    if (ids.length === 0) return;
    setBulkBusy(true);
    setBulkError(null);
    try {
      await bulkUpdateContentBanners(ids, is_active);
      await queryClient.invalidateQueries({ queryKey: ["admin", "content", "banners"] });
      setCheckedIds(new Set());
    } catch (e) {
      setBulkError(
        e instanceof ApiError ? e.body.message ?? e.message : "Не удалось применить",
      );
    } finally {
      setBulkBusy(false);
    }
  }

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
          Загрузите фото баннера — файл сохранится в облаке. Ссылку выберите через
          поиск: раздел сайта, категория или конкретный сорт.
        </p>
      </AdminHowTo>

      <AdminSplitLayout
        listLabel="Баннеры"
        mobileDetailOnly={editing}
        onMobileBack={() => {
          setSelectedId(null);
          setIsNew(false);
          setForm(emptyForm());
        }}
        list={
          <div className="flex h-full min-h-0 flex-col">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border p-3">
              <p className="text-sm font-medium">Список</p>
              <Button type="button" size="sm" onClick={openNew}>
                <Plus className="size-4" aria-hidden />
                Добавить
              </Button>
            </div>
            {checkedIds.size > 0 ? (
              <div className="space-y-1.5 border-b border-border bg-muted/40 px-3 py-2">
                <p className="text-xs font-medium">Выбрано: {checkedIds.size}</p>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={bulkBusy}
                    onClick={() => void runBulk(true)}
                  >
                    Включить
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={bulkBusy}
                    onClick={() => void runBulk(false)}
                  >
                    Отключить
                  </Button>
                  <button
                    type="button"
                    className="text-xs text-muted-foreground underline-offset-2 hover:underline"
                    onClick={() => setCheckedIds(new Set())}
                  >
                    Снять
                  </button>
                </div>
                {bulkError ? (
                  <p className="text-xs text-destructive">{bulkError}</p>
                ) : null}
              </div>
            ) : null}
            {isError ? (
              <p className="p-3 text-sm text-destructive">Не удалось загрузить.</p>
            ) : null}
            {isLoading ? (
              <p className="p-3 text-sm text-muted-foreground">Загрузка…</p>
            ) : (
              <div className="min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-muted/80 text-xs text-muted-foreground backdrop-blur-sm">
                    <tr>
                      <th className="w-8 p-2">
                        <input
                          type="checkbox"
                          className="size-4"
                          checked={allChecked}
                          aria-label="Выбрать все"
                          onChange={() => {
                            setCheckedIds(
                              allChecked
                                ? new Set()
                                : new Set(sorted.map((b) => b.id)),
                            );
                          }}
                        />
                      </th>
                      <th className="w-8 p-2" />
                      <th className="p-2">Заголовок</th>
                      <th className="p-2">Активен</th>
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
                        <td className="p-2">
                          <input
                            type="checkbox"
                            className="size-4"
                            checked={checkedIds.has(banner.id)}
                            aria-label={`Выбрать ${banner.title}`}
                            onChange={() => toggleCheck(banner.id)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </td>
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
                        <td className="p-2">{banner.is_active ? "да" : "нет"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        }
        detail={
          editing ? (
            <section className="min-w-0 max-w-full space-y-4 p-3 sm:p-4">
              <h3 className="font-medium">{isNew ? "Новый баннер" : "Редактирование"}</h3>
          <div className="grid min-w-0 max-w-full grid-cols-1 gap-4 md:grid-cols-2">
            <label className="min-w-0 space-y-1 md:col-span-2">
              <span className="text-sm font-medium">Заголовок</span>
              <input
                className={ADMIN_FIELD_CLASS}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </label>
            <label className="min-w-0 space-y-1 md:col-span-2">
              <span className="text-sm font-medium">Подзаголовок</span>
              <textarea
                className={cn(ADMIN_FIELD_CLASS, "min-h-[80px] resize-y py-2")}
                value={form.subtitle}
                onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
              />
            </label>
            <div className="min-w-0 max-w-full md:col-span-2">
              <AdminImageUploadField
                zone="banners"
                value={form.image_url}
                onChange={(image_url) => setForm((f) => ({ ...f, image_url }))}
              />
            </div>
            <div className="min-w-0 max-w-full md:col-span-2">
              <AdminLinkPickerField
                value={form.link_url}
                onChange={(link_url) => setForm((f) => ({ ...f, link_url }))}
              />
            </div>
            <label className="min-w-0 space-y-1">
              <span className="text-sm font-medium">Показывать с</span>
              <input
                type="datetime-local"
                className={ADMIN_FIELD_CLASS}
                value={form.valid_from}
                onChange={(e) => setForm((f) => ({ ...f, valid_from: e.target.value }))}
              />
            </label>
            <label className="min-w-0 space-y-1">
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
            {!isNew && selectedId ? (
              <Button
                type="button"
                variant="outline"
                className="text-destructive"
                onClick={() => {
                  const b = sorted.find((x) => x.id === selectedId);
                  if (b) setDeleteTarget(b);
                }}
              >
                <Trash2 className="size-4" aria-hidden />
                Удалить
              </Button>
            ) : null}
          </div>
            </section>
          ) : (
            <p className="p-6 text-sm text-muted-foreground">
              Выберите баннер в списке слева или нажмите «Добавить».
            </p>
          )
        }
      />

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
