"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ExternalLink, GripVertical, Plus, Trash2 } from "lucide-react";
import { z } from "zod";

import { AdminConfirmDialog } from "@/components/features/admin/admin-confirm-dialog";
import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { SeasonalityFeedPost } from "@/components/features/seasonality/seasonality-feed-post";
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
import { seasonalityImageSrc } from "@/lib/seasonality/fetch-seasonality";
import { cn } from "@/lib/utils";

const flowerLinkSchema = z.object({
  label: z.string().trim().min(1, "Название").max(120),
  href: z.string().trim().min(1, "Ссылка").max(500),
});

const postSchema = z.object({
  title: z.string().trim().min(1, "Введите заголовок").max(200),
  excerpt: z.string().max(500),
  body: z.string().max(4000),
  image_url: z.string().trim().min(1, "Укажите URL изображения").max(500),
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
    image_url: "/brand/sva-10.svg",
    flower_links: [{ label: "", href: "/catalog" }],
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

export function SeasonalityEditorView() {
  const { data: posts = [], isLoading, isError } = useContentSeasonality();
  const createMutation = useCreateContentSeasonalityPost();
  const updateMutation = useUpdateContentSeasonalityPost();
  const deleteMutation = useDeleteContentSeasonalityPost();

  const sorted = useMemo(
    () => [...posts].sort((a, b) => a.sort_order - b.sort_order),
    [posts],
  );

  const [dragId, setDragId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState<PostForm>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminSeasonalityPost | null>(null);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const previewPost = sorted.find((p) => p.is_active) ?? sorted[0];

  function openNew() {
    setIsNew(true);
    setSelectedId(null);
    setForm(emptyForm());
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
    const next = reorderList(sorted, dragIdValue, targetId);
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
  const previewSrc = seasonalityImageSrc(form.image_url);

  return (
    <div className="space-y-6" data-testid="admin-seasonality-editor">
      <AdminPageHeader
        title="Сезонность"
        description="Посты с фото, текстом и ссылками на цветы — видны всем гостям на /seasonality."
        actions={
          <Link
            href="/seasonality"
            target="_blank"
            className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}
          >
            <ExternalLink className="size-4" aria-hidden />
            Открыть раздел
          </Link>
        }
      />

      <AdminHowTo>
        <p>
          Каждый пост — карточка с изображением, кратким описанием и ссылками на товары в
          каталоге (например <code className="text-xs">/catalog/uuid-товара</code>). Первый
          активный пост на странице показывается крупнее.
        </p>
      </AdminHowTo>

      {previewPost ? (
        <section className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">Превью</h2>
          <div className="max-w-3xl">
            <SeasonalityFeedPost
              post={{
                ...previewPost,
                flower_links: previewPost.flower_links ?? [],
              }}
              variant="feed"
            />
          </div>
        </section>
      ) : null}

      <div className="flex justify-end">
        <Button type="button" onClick={openNew}>
          <Plus className="size-4" aria-hidden />
          Добавить пост
        </Button>
      </div>

      {isError ? (
        <p className="text-sm text-destructive">Не удалось загрузить публикации.</p>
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
                <th className="p-2">Ссылки</th>
                <th className="p-2">Активен</th>
                <th className="w-12 p-2" />
              </tr>
            </thead>
            <tbody>
              {sorted.map((post) => (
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
                  <td className="p-2">
                    <button
                      type="button"
                      className="text-left font-medium hover:underline"
                      onClick={() => openEdit(post)}
                    >
                      {post.title}
                    </button>
                  </td>
                  <td className="p-2 text-muted-foreground">
                    {post.flower_links?.length ?? 0}
                  </td>
                  <td className="p-2">{post.is_active ? "да" : "нет"}</td>
                  <td className="p-2">
                    <button
                      type="button"
                      className="rounded p-1 text-muted-foreground hover:text-destructive"
                      aria-label="Удалить"
                      onClick={() => setDeleteTarget(post)}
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
          <h3 className="font-medium">{isNew ? "Новый пост" : "Редактирование"}</h3>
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
              <span className="text-sm font-medium">Краткое описание</span>
              <textarea
                className={cn(ADMIN_FIELD_CLASS, "min-h-[72px] py-2")}
                value={form.excerpt}
                onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="text-sm font-medium">Текст поста</span>
              <textarea
                className={cn(ADMIN_FIELD_CLASS, "min-h-[120px] py-2")}
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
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

            <div className="space-y-2 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">Ссылки на цветы</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      flower_links: [...f.flower_links, { label: "", href: "/catalog" }],
                    }))
                  }
                >
                  <Plus className="size-4" aria-hidden />
                  Добавить ссылку
                </Button>
              </div>
              <ul className="space-y-2">
                {form.flower_links.map((link, index) => (
                  <li key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <input
                      className={ADMIN_FIELD_CLASS}
                      placeholder="Название (например, Роза Red Naomi)"
                      value={link.label}
                      onChange={(e) =>
                        setForm((f) => {
                          const next = [...f.flower_links];
                          next[index] = { ...next[index], label: e.target.value };
                          return { ...f, flower_links: next };
                        })
                      }
                    />
                    <input
                      className={ADMIN_FIELD_CLASS}
                      placeholder="/catalog/…"
                      value={link.href}
                      onChange={(e) =>
                        setForm((f) => {
                          const next = [...f.flower_links];
                          next[index] = { ...next[index], href: e.target.value };
                          return { ...f, flower_links: next };
                        })
                      }
                    />
                    <button
                      type="button"
                      className="rounded p-2 text-muted-foreground hover:text-destructive"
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
                  </li>
                ))}
              </ul>
            </div>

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
            <div className="relative mx-auto aspect-[16/10] max-w-sm overflow-hidden rounded-lg border border-border">
              <Image src={previewSrc} alt="" fill className="object-cover" sizes="320px" />
            </div>
          ) : null}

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
          </div>
        </section>
      ) : null}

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
