"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExternalLink, GripVertical, Plus, Trash2 } from "lucide-react";
import { z } from "zod";

import { AdminConfirmDialog } from "@/components/features/admin/admin-confirm-dialog";
import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminImageUploadField } from "@/components/features/admin/admin-image-upload-field";
import { AdminLinkPickerField } from "@/components/features/admin/admin-link-picker-field";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { AdminSplitLayout } from "@/components/features/admin/admin-split-layout";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AdminSeasonalityPost } from "@/lib/admin/content/api";
import { ADMIN_FIELD_CLASS } from "@/lib/admin/content/product-schema";
import {
  useContentSeasonality,
  useCreateContentSeasonalityPost,
  useDeleteContentSeasonalityPost,
  useUpdateContentSeasonalityPost,
} from "@/lib/admin/content/queries";
import { ApiError } from "@/lib/api/client";
import {
  SEASONALITY_SECTIONS,
  type SeasonalitySectionId,
} from "@/lib/seasonality/sections";
import { cn } from "@/lib/utils";

const flowerLinkSchema = z.object({
  label: z.string().trim().min(1, "Название").max(120),
  href: z.string().trim().min(1, "Ссылка").max(500),
});

const postSchema = z.object({
  title: z.string().trim().min(1, "Введите заголовок").max(200),
  excerpt: z.string().max(500),
  body: z.string().max(4000),
  image_url: z.string().trim().min(1, "Загрузите изображение").max(500),
  section: z.enum(["season", "supply", "trends"]),
  flower_links: z.array(flowerLinkSchema),
  is_active: z.boolean(),
  valid_from: z.string(),
  valid_to: z.string(),
});

type PostForm = z.infer<typeof postSchema>;

function emptyForm(): PostForm {
  return {
    title: "",
    excerpt: "",
    body: "",
    image_url: "",
    section: "season",
    flower_links: [{ label: "", href: "" }],
    is_active: true,
    valid_from: "",
    valid_to: "",
  };
}

function postToForm(post: AdminSeasonalityPost): PostForm {
  return {
    title: post.title,
    excerpt: post.excerpt ?? "",
    body: post.body ?? "",
    image_url: post.image_url,
    section: post.section ?? "season",
    flower_links:
      post.flower_links.length > 0
        ? post.flower_links.map((l) => ({ label: l.label, href: l.href }))
        : [{ label: "", href: "/catalog" }],
    is_active: post.is_active,
    valid_from: post.valid_from ? post.valid_from.slice(0, 16) : "",
    valid_to: post.valid_to ? post.valid_to.slice(0, 16) : "",
  };
}

function formToBody(form: PostForm) {
  const links = form.flower_links
    .map((l) => ({ label: l.label.trim(), href: l.href.trim() }))
    .filter((l) => l.label && l.href);
  return {
    title: form.title,
    excerpt: form.excerpt || undefined,
    body: form.body || undefined,
    image_url: form.image_url,
    section: form.section,
    flower_links: links,
    is_active: form.is_active,
    valid_from: form.valid_from ? new Date(form.valid_from).toISOString() : null,
    valid_to: form.valid_to ? new Date(form.valid_to).toISOString() : null,
  };
}

function reorderList(items: AdminSeasonalityPost[], dragId: string, targetId: string) {
  const list = [...items];
  const from = list.findIndex((p) => p.id === dragId);
  const to = list.findIndex((p) => p.id === targetId);
  if (from < 0 || to < 0 || from === to) return items;
  const [moved] = list.splice(from, 1);
  list.splice(to, 0, moved);
  return list;
}

export function SeasonalityEditorView({
  fixedSection,
  title = "Сезонность",
  description = "Посты раздела «Сезонность» на сайте.",
  publicHref = "/seasonality",
}: {
  fixedSection?: SeasonalitySectionId;
  title?: string;
  description?: string;
  publicHref?: string;
} = {}) {
  const { data: posts = [], isLoading, isError } = useContentSeasonality();
  const createMutation = useCreateContentSeasonalityPost();
  const updateMutation = useUpdateContentSeasonalityPost();
  const deleteMutation = useDeleteContentSeasonalityPost();

  const sorted = useMemo(
    () => [...posts].sort((a, b) => a.sort_order - b.sort_order),
    [posts],
  );
  const visiblePosts = useMemo(
    () =>
      fixedSection
        ? sorted.filter((p) => (p.section ?? "season") === fixedSection)
        : sorted,
    [sorted, fixedSection],
  );

  const [dragId, setDragId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState<PostForm>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminSeasonalityPost | null>(null);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  function openNew() {
    setIsNew(true);
    setSelectedId(null);
    setForm({ ...emptyForm(), section: fixedSection ?? "season" });
    setError(null);
    setSaved(false);
  }

  function openEdit(post: AdminSeasonalityPost) {
    setIsNew(false);
    setSelectedId(post.id);
    setForm(postToForm(post));
    setError(null);
    setSaved(false);
  }

  async function save() {
    setError(null);
    const parsed = postSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Проверьте поля");
      return;
    }
    const body = formToBody(parsed.data);
    if (fixedSection) {
      body.section = fixedSection;
    }
    try {
      if (isNew) {
        await createMutation.mutateAsync(body);
        setIsNew(false);
        setSelectedId(null);
        setForm(emptyForm());
      } else if (selectedId) {
        await updateMutation.mutateAsync({ postId: selectedId, body });
      }
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось сохранить");
    }
  }

  function requestSave() {
    if (!form.is_active && !isNew) {
      setDeactivateOpen(true);
      return;
    }
    void save();
  }

  async function applyReorder(dragIdValue: string, targetId: string) {
    const next = reorderList(visiblePosts, dragIdValue, targetId);
    for (let i = 0; i < next.length; i += 1) {
      if (next[i].sort_order !== i) {
        await updateMutation.mutateAsync({
          postId: next[i].id,
          body: { sort_order: i },
        });
      }
    }
    setDragId(null);
  }

  const editing = isNew || selectedId !== null;

  return (
    <div className="min-w-0 max-w-full space-y-6" data-testid="admin-seasonality-editor">
      <AdminPageHeader
        title={title}
        description={description}
        actions={
          <Link
            href={publicHref}
            target="_blank"
            className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}
          >
            <ExternalLink className="size-4 shrink-0" aria-hidden />
            <span className="whitespace-normal">Открыть на сайте</span>
          </Link>
        }
      />

      <AdminHowTo>
        <p>
          Фото загружается в облако — без путей и папок на диске. Ссылки на сорта и категории
          выбирайте через поиск; подпись кнопки можно отредактировать.
        </p>
      </AdminHowTo>

      <AdminSplitLayout
        listLabel="Публикации"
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
            {isError ? (
              <p className="p-3 text-sm text-destructive">Не удалось загрузить.</p>
            ) : null}
            {isLoading ? (
              <p className="p-3 text-sm text-muted-foreground">Загрузка…</p>
            ) : (
              <div className="min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto">
                <table className="w-full min-w-0 text-left text-sm">
                  <thead className="sticky top-0 bg-muted/80 text-xs text-muted-foreground backdrop-blur-sm">
                    <tr>
                      <th className="w-8 p-2" />
                      {!fixedSection ? <th className="p-2">Раздел</th> : null}
                      <th className="p-2">Заголовок</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePosts.map((post) => (
                      <tr
                        key={post.id}
                        data-testid="admin-seasonality-row"
                        draggable
                        onDragStart={() => setDragId(post.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => void applyReorder(dragId!, post.id)}
                        className={cn(
                          "border-t border-border",
                          !post.is_active && "bg-muted/30",
                          selectedId === post.id && "bg-primary/5",
                        )}
                      >
                        <td className="p-2 text-muted-foreground">
                          <GripVertical className="size-4 cursor-grab" />
                        </td>
                        {!fixedSection ? (
                          <td className="p-2 text-xs text-muted-foreground">
                            {SEASONALITY_SECTIONS.find((s) => s.id === post.section)?.label ??
                              "Сезонность"}
                          </td>
                        ) : null}
                        <td className="p-2">
                          <button
                            type="button"
                            className="text-left font-medium hover:underline"
                            onClick={() => openEdit(post)}
                          >
                            {post.title}
                          </button>
                        </td>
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
              <h3 className="font-medium">{isNew ? "Новый пост" : "Редактирование"}</h3>
          <div className="grid min-w-0 max-w-full grid-cols-1 gap-4 md:grid-cols-2">
            {!fixedSection ? (
              <label className="min-w-0 space-y-1 md:col-span-2">
                <span className="text-sm font-medium">Подраздел</span>
                <select
                  className={ADMIN_FIELD_CLASS}
                  value={form.section}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      section: e.target.value as SeasonalitySectionId,
                    }))
                  }
                >
                  {SEASONALITY_SECTIONS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="min-w-0 space-y-1 md:col-span-2">
              <span className="text-sm font-medium">Заголовок</span>
              <input
                className={ADMIN_FIELD_CLASS}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </label>
            <label className="min-w-0 space-y-1 md:col-span-2">
              <span className="text-sm font-medium">Краткое описание</span>
              <textarea
                className={cn(ADMIN_FIELD_CLASS, "min-h-[72px] resize-y py-2")}
                value={form.excerpt}
                onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
              />
            </label>
            <label className="min-w-0 space-y-1 md:col-span-2">
              <span className="text-sm font-medium">Текст поста</span>
              <textarea
                className={cn(ADMIN_FIELD_CLASS, "min-h-[120px] resize-y py-2")}
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              />
            </label>
            <div className="min-w-0 max-w-full md:col-span-2">
              <AdminImageUploadField
                zone="seasonality"
                value={form.image_url}
                aspectClassName="aspect-[16/10]"
                onChange={(image_url) => setForm((f) => ({ ...f, image_url }))}
              />
            </div>

            <div className="min-w-0 max-w-full space-y-2 md:col-span-2">
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">Ссылки на цветы</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      flower_links: [...f.flower_links, { label: "", href: "" }],
                    }))
                  }
                >
                  <Plus className="size-4" aria-hidden />
                  Добавить ссылку
                </Button>
              </div>
              <ul className="min-w-0 space-y-4">
                {form.flower_links.map((link, index) => (
                  <li
                    key={index}
                    className="min-w-0 max-w-full space-y-2 rounded-lg border border-border p-3"
                  >
                    <AdminLinkPickerField
                      label="Куда ведёт"
                      placeholder="Найти сорт или категорию…"
                      value={link.href}
                      onChange={(href) =>
                        setForm((f) => {
                          const next = [...f.flower_links];
                          next[index] = { ...next[index], href };
                          return { ...f, flower_links: next };
                        })
                      }
                      onPick={(target) =>
                        setForm((f) => {
                          const next = [...f.flower_links];
                          next[index] = {
                            label: target.label,
                            href: target.href,
                          };
                          return { ...f, flower_links: next };
                        })
                      }
                    />
                    <label className="block min-w-0 space-y-1">
                      <span className="text-xs text-muted-foreground">
                        Подпись на кнопке (можно изменить)
                      </span>
                      <input
                        className={ADMIN_FIELD_CLASS}
                        value={link.label}
                        onChange={(e) =>
                          setForm((f) => {
                            const next = [...f.flower_links];
                            next[index] = { ...next[index], label: e.target.value };
                            return { ...f, flower_links: next };
                          })
                        }
                      />
                    </label>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        className="rounded p-2 text-sm text-muted-foreground hover:text-destructive"
                        aria-label="Удалить ссылку"
                        disabled={form.flower_links.length <= 1}
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            flower_links: f.flower_links.filter((_, i) => i !== index),
                          }))
                        }
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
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
              <Link href="/seasonality" className="underline" target="_blank">
                Проверить на сайте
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
                  const p = sorted.find((x) => x.id === selectedId);
                  if (p) setDeleteTarget(p);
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
              Выберите пост в списке слева или нажмите «Добавить».
            </p>
          )
        }
      />

      <AdminConfirmDialog
        open={deactivateOpen}
        title="Деактивировать пост?"
        description="Публикация сразу пропадёт с сайта."
        confirmLabel="Сохранить"
        onCancel={() => setDeactivateOpen(false)}
        onConfirm={() => {
          setDeactivateOpen(false);
          void save();
        }}
      />

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить пост?"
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
