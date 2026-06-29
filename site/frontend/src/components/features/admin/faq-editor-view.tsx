"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { z } from "zod";

import { AdminConfirmDialog } from "@/components/features/admin/admin-confirm-dialog";
import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AdminFaqItem } from "@/lib/admin/content/api";
import {
  useContentFaq,
  useCreateContentFaq,
  useDeleteContentFaq,
  useUpdateContentFaq,
} from "@/lib/admin/content/queries";
import { ADMIN_FIELD_CLASS } from "@/lib/admin/content/product-schema";
import {
  FAQ_CATEGORY_ORDER,
  faqCategorySortKey,
  faqCategoryTitle,
} from "@/lib/faq/categories";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const faqFormSchema = z.object({
  category: z.string().trim().min(1, "Укажите категорию"),
  question: z.string().trim().min(1, "Введите вопрос").max(500),
  answer: z.string().trim().min(1, "Введите ответ").max(4000),
  is_active: z.boolean(),
});

type FaqFormState = z.infer<typeof faqFormSchema>;

function emptyForm(category: string): FaqFormState {
  return {
    category,
    question: "",
    answer: "",
    is_active: true,
  };
}

function itemToForm(item: AdminFaqItem): FaqFormState {
  return {
    category: item.category,
    question: item.question,
    answer: item.answer,
    is_active: item.is_active,
  };
}

function groupByCategory(items: AdminFaqItem[]): Map<string, AdminFaqItem[]> {
  const map = new Map<string, AdminFaqItem[]>();
  for (const item of items) {
    const list = map.get(item.category) ?? [];
    list.push(item);
    map.set(item.category, list);
  }
  for (const [, list] of map) {
    list.sort((a, b) => a.sort_order - b.sort_order || a.question.localeCompare(b.question));
  }
  return map;
}

function FaqPreviewAccordion({ items }: { items: AdminFaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const previewItems = items.filter((i) => i.is_active);

  if (previewItems.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Нет активных вопросов в категории для превью.
      </p>
    );
  }

  return (
    <div className="rounded-xl border border-border">
      {previewItems.map((item) => {
        const open = openId === item.id;
        return (
          <div key={item.id} className="border-b border-border last:border-b-0">
            <button
              type="button"
              className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left text-sm font-medium"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : item.id)}
            >
              <span>{item.question}</span>
              <span className="shrink-0 text-muted-foreground">{open ? "−" : "+"}</span>
            </button>
            {open ? (
              <div className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function FaqEditorView() {
  const searchParams = useSearchParams();
  const inactiveOnly = searchParams.get("is_active") === "false";

  const { data: items = [], isLoading, isError } = useContentFaq(
    inactiveOnly ? { is_active: false } : undefined,
  );
  const createMutation = useCreateContentFaq();
  const updateMutation = useUpdateContentFaq();
  const deleteMutation = useDeleteContentFaq();

  const grouped = useMemo(() => groupByCategory(items), [items]);
  const categories = useMemo(() => {
    const ids = new Set([...FAQ_CATEGORY_ORDER, ...grouped.keys()]);
    return [...ids].sort(
      (a, b) => faqCategorySortKey(a) - faqCategorySortKey(b) || a.localeCompare(b),
    );
  }, [grouped]);

  const [activeCategory, setActiveCategory] = useState("catalog");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState<FaqFormState>(() => emptyForm("catalog"));
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [answerWarning, setAnswerWarning] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [customCategory, setCustomCategory] = useState(false);

  const categoryItems = grouped.get(activeCategory) ?? [];
  const selected = items.find((i) => i.id === selectedId) ?? null;

  function openNew() {
    setIsNew(true);
    setSelectedId(null);
    setForm(emptyForm(activeCategory));
    setCustomCategory(
      !(FAQ_CATEGORY_ORDER as readonly string[]).includes(activeCategory),
    );
    setFieldError(null);
    setSaveError(null);
    setSaved(false);
  }

  function openEdit(item: AdminFaqItem) {
    setIsNew(false);
    setSelectedId(item.id);
    setForm(itemToForm(item));
    setCustomCategory(
      !(FAQ_CATEGORY_ORDER as readonly string[]).includes(item.category),
    );
    setFieldError(null);
    setSaveError(null);
    setSaved(false);
  }

  async function save() {
    setFieldError(null);
    setSaveError(null);
    setAnswerWarning(null);
    const parsed = faqFormSchema.safeParse(form);
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Проверьте поля");
      return;
    }
    if (parsed.data.answer.length > 3500) {
      setAnswerWarning(
        "Длинный ответ: на mobile читается тяжело (рекомендуем до 3500 символов).",
      );
    }

    try {
      if (isNew) {
        const maxOrder = categoryItems.reduce((m, i) => Math.max(m, i.sort_order), -1);
        await createMutation.mutateAsync({
          ...parsed.data,
          sort_order: maxOrder + 1,
        });
        setIsNew(false);
        setForm(emptyForm(activeCategory));
      } else if (selectedId) {
        await updateMutation.mutateAsync({
          faqId: selectedId,
          body: parsed.data,
        });
      }
      setSaved(true);
    } catch (e) {
      setSaveError(
        e instanceof ApiError ? e.body.message ?? e.message : "Не удалось сохранить",
      );
    }
  }

  function requestSave() {
    if (selected && form.is_active === false && selected.is_active) {
      setDeactivateOpen(true);
      return;
    }
    void save();
  }

  async function moveItem(item: AdminFaqItem, direction: -1 | 1) {
    const list = [...categoryItems];
    const idx = list.findIndex((i) => i.id === item.id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;
    const a = list[idx];
    const b = list[swapIdx];
    await updateMutation.mutateAsync({
      faqId: a.id,
      body: { sort_order: b.sort_order },
    });
    await updateMutation.mutateAsync({
      faqId: b.id,
      body: { sort_order: a.sort_order },
    });
  }

  const editing = isNew || selectedId !== null;

  return (
    <div className="space-y-6" data-testid="admin-faq-editor">
      <AdminPageHeader
        title="Вопросы и ответы"
        description="FAQ на странице «Помощь». Неактивные записи скрыты с сайта."
        actions={
          <Link
            href="/faq"
            target="_blank"
            className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}
          >
            <ExternalLink className="size-4" aria-hidden />
            Открыть /faq
          </Link>
        }
      />

      <AdminHowTo>
        <p>
          Вопросы группируются по категории. Короткая формулировка — в вопросе,
          развёрнутый ответ — в ответе. Неактивные записи не показываются на{" "}
          <Link href="/faq" className="underline" target="_blank">
            /faq
          </Link>
          .
        </p>
      </AdminHowTo>

      {inactiveOnly ? (
        <p className="text-sm text-muted-foreground">
          Показаны только черновики (неактивные).{" "}
          <Link href="/admin/content/faq" className="underline">
            Все вопросы
          </Link>
        </p>
      ) : null}

      {isError ? (
        <p className="text-sm text-destructive">Не удалось загрузить FAQ.</p>
      ) : null}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="space-y-1">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Категории
          </p>
          {categories.map((cat) => {
            const count = grouped.get(cat)?.length ?? 0;
            return (
              <button
                key={cat}
                type="button"
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm",
                  activeCategory === cat
                    ? "bg-muted font-medium"
                    : "text-muted-foreground hover:bg-muted/50",
                )}
                onClick={() => {
                  setActiveCategory(cat);
                  setSelectedId(null);
                  setIsNew(false);
                }}
              >
                <span className="truncate">{faqCategoryTitle(cat)}</span>
                <span className="ml-2 tabular-nums text-xs">{count}</span>
              </button>
            );
          })}
        </aside>

        <div className="space-y-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-medium">{faqCategoryTitle(activeCategory)}</h2>
            <Button type="button" onClick={openNew}>
              <Plus className="size-4" aria-hidden />
              Добавить вопрос
            </Button>
          </div>

          <section className="space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">
              Превью (как на сайте)
            </h3>
            <FaqPreviewAccordion items={categoryItems} />
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">Список</h3>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {categoryItems.length === 0 ? (
                <li className="p-4 text-sm text-muted-foreground">Нет вопросов в категории</li>
              ) : (
                categoryItems.map((item) => (
                  <li
                    key={item.id}
                    data-testid="admin-faq-item"
                    className={cn(
                      "flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between",
                      !item.is_active && "bg-muted/30",
                      selectedId === item.id && "bg-primary/5",
                    )}
                  >
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left text-sm"
                      onClick={() => openEdit(item)}
                    >
                      <span className="font-medium">{item.question}</span>
                      {!item.is_active ? (
                        <span className="ml-2 text-xs text-amber-700 dark:text-amber-400">
                          черновик
                        </span>
                      ) : null}
                    </button>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label="Выше"
                        onClick={() => void moveItem(item, -1)}
                      >
                        <ChevronUp className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label="Ниже"
                        onClick={() => void moveItem(item, 1)}
                      >
                        <ChevronDown className="size-4" />
                      </Button>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </section>

          {editing ? (
            <section className="space-y-4 rounded-xl border border-border p-4">
              <h3 className="font-medium">
                {isNew ? "Новый вопрос" : "Редактирование"}
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1 md:col-span-2">
                  <label htmlFor="faq-category" className="text-sm font-medium">
                    Категория
                  </label>
                  {customCategory ? (
                    <input
                      id="faq-category"
                      className={ADMIN_FIELD_CLASS}
                      value={form.category}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, category: e.target.value }))
                      }
                      placeholder="slug, например catalog"
                    />
                  ) : (
                    <select
                      id="faq-category"
                      className={ADMIN_FIELD_CLASS}
                      value={form.category}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === "__new__") {
                          setCustomCategory(true);
                          setForm((f) => ({ ...f, category: "" }));
                        } else {
                          setForm((f) => ({ ...f, category: v }));
                        }
                      }}
                    >
                      {FAQ_CATEGORY_ORDER.map((id) => (
                        <option key={id} value={id}>
                          {faqCategoryTitle(id)}
                        </option>
                      ))}
                      <option value="__new__">Новая категория…</option>
                    </select>
                  )}
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label htmlFor="faq-question" className="text-sm font-medium">
                    Вопрос
                  </label>
                  <input
                    id="faq-question"
                    className={ADMIN_FIELD_CLASS}
                    value={form.question}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, question: e.target.value }))
                    }
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label htmlFor="faq-answer" className="text-sm font-medium">
                    Ответ
                  </label>
                  <textarea
                    id="faq-answer"
                    rows={6}
                    maxLength={4000}
                    className={cn(ADMIN_FIELD_CLASS, "min-h-[140px] py-2")}
                    value={form.answer}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, answer: e.target.value }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    {form.answer.length} / 4000
                  </p>
                </div>

                <label className="flex items-center gap-2 text-sm md:col-span-2">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, is_active: e.target.checked }))
                    }
                  />
                  Активен (виден на /faq)
                </label>
              </div>

              {answerWarning ? (
                <p className="text-sm text-amber-700 dark:text-amber-400" role="status">
                  {answerWarning}
                </p>
              ) : null}
              {fieldError ? (
                <p className="text-sm text-destructive" role="alert">
                  {fieldError}
                </p>
              ) : null}
              {saveError ? (
                <p className="text-sm text-destructive" role="alert">
                  {saveError}
                </p>
              ) : null}
              {saved ? (
                <p className="text-sm text-primary" role="status">
                  Сохранено.{" "}
                  <Link href="/faq" className="underline" target="_blank">
                    Проверить на /faq
                  </Link>
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={requestSave}
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  Сохранить
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsNew(false);
                    setSelectedId(null);
                    setSaved(false);
                  }}
                >
                  Отмена
                </Button>
                {!isNew && selectedId ? (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => setDeleteOpen(true)}
                  >
                    Удалить
                  </Button>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      </div>

      <AdminConfirmDialog
        open={deactivateOpen}
        title="Деактивировать вопрос?"
        description="Вопрос пропадёт с сайта сразу после сохранения."
        confirmLabel="Сохранить"
        onCancel={() => setDeactivateOpen(false)}
        onConfirm={() => {
          setDeactivateOpen(false);
          void save();
        }}
      />

      <AdminConfirmDialog
        open={deleteOpen}
        title="Удалить вопрос?"
        description="Запись будет удалена безвозвратно."
        confirmLabel="Удалить"
        variant="danger"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          if (!selectedId) return;
          deleteMutation.mutate(selectedId, {
            onSuccess: () => {
              setDeleteOpen(false);
              setSelectedId(null);
              setIsNew(false);
            },
          });
        }}
      />
    </div>
  );
}
