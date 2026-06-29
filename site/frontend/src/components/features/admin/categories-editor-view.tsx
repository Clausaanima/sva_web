"use client";

import { useMemo, useState } from "react";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { z } from "zod";

import { AdminConfirmDialog } from "@/components/features/admin/admin-confirm-dialog";
import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import type { AdminCategory } from "@/lib/admin/content/api";
import { ADMIN_FIELD_CLASS } from "@/lib/admin/content/product-schema";
import {
  useContentCategories,
  useCreateContentCategory,
  useDeleteContentCategory,
  useUpdateContentCategory,
} from "@/lib/admin/content/queries";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const categoryNameSchema = z
  .string()
  .trim()
  .min(1, "Введите название")
  .max(200, "Не более 200 символов");

function reorderList(
  items: AdminCategory[],
  dragId: string,
  targetId: string,
): AdminCategory[] {
  const list = [...items];
  const from = list.findIndex((c) => c.id === dragId);
  const to = list.findIndex((c) => c.id === targetId);
  if (from < 0 || to < 0 || from === to) return items;
  const [moved] = list.splice(from, 1);
  list.splice(to, 0, moved);
  return list;
}

export function CategoriesEditorView() {
  const { data: categories = [], isLoading, isError } = useContentCategories();
  const createMutation = useCreateContentCategory();
  const updateMutation = useUpdateContentCategory();
  const deleteMutation = useDeleteContentCategory();

  const sorted = useMemo(
    () =>
      [...categories].sort(
        (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name),
      ),
    [categories],
  );

  const [dragId, setDragId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<AdminCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);

  async function addCategory() {
    setError(null);
    const parsed = categoryNameSchema.safeParse(newName);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Проверьте название");
      return;
    }
    try {
      const maxOrder = sorted.reduce((m, c) => Math.max(m, c.sort_order), -1);
      await createMutation.mutateAsync({
        name: parsed.data,
        sort_order: maxOrder + 1,
        is_active: true,
      });
      setNewName("");
    } catch (e) {
      setError(
        e instanceof ApiError ? e.body.message ?? e.message : "Не удалось создать",
      );
    }
  }

  async function saveName(category: AdminCategory) {
    const parsed = categoryNameSchema.safeParse(editName);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Проверьте название");
      return;
    }
    if (parsed.data === category.name) {
      setEditingId(null);
      return;
    }
    try {
      await updateMutation.mutateAsync({
        categoryId: category.id,
        body: { name: parsed.data },
      });
      setEditingId(null);
      setError(null);
    } catch (e) {
      setError(
        e instanceof ApiError ? e.body.message ?? e.message : "Не удалось сохранить",
      );
    }
  }

  async function toggleActive(category: AdminCategory, next: boolean) {
    if (!next && category.is_active) {
      setDeactivateTarget(category);
      return;
    }
    await updateMutation.mutateAsync({
      categoryId: category.id,
      body: { is_active: next },
    });
  }

  async function applyReorder(draggedId: string, targetId: string) {
    const next = reorderList(sorted, draggedId, targetId);
    const updates = next
      .map((cat, index) => ({ cat, index }))
      .filter(({ cat, index }) => cat.sort_order !== index);
    for (const { cat, index } of updates) {
      await updateMutation.mutateAsync({
        categoryId: cat.id,
        body: { sort_order: index },
      });
    }
    setDragId(null);
  }

  return (
    <div className="space-y-6" data-testid="admin-categories-editor">
      <AdminPageHeader
        title="Категории"
        description="Группировка в каталоге и фильтрах. Порядок — перетаскиванием строк."
      />

      <AdminHowTo>
        <p>
          Категории задают группировку в каталоге и фильтры. Порядок меняется
          перетаскиванием. Не удаляйте категорию с товарами — сначала перенесите
          позиции в другую категорию.
        </p>
      </AdminHowTo>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 space-y-1">
          <span className="text-sm font-medium">Новая категория</span>
          <input
            className={ADMIN_FIELD_CLASS}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Название"
            onKeyDown={(e) => {
              if (e.key === "Enter") void addCategory();
            }}
          />
        </label>
        <Button
          type="button"
          onClick={() => void addCategory()}
          disabled={createMutation.isPending}
        >
          <Plus className="size-4" aria-hidden />
          Добавить
        </Button>
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {isError ? (
        <p className="text-sm text-destructive">Не удалось загрузить категории.</p>
      ) : null}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="w-10 p-2" aria-label="Порядок" />
                <th className="p-2 font-medium">Название</th>
                <th className="p-2 font-medium">Товаров</th>
                <th className="p-2 font-medium">Активна</th>
                <th className="w-12 p-2" aria-label="Действия" />
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-muted-foreground">
                    Категорий пока нет
                  </td>
                </tr>
              ) : (
                sorted.map((category) => (
                  <tr
                    key={category.id}
                    data-testid="admin-category-row"
                    draggable
                    onDragStart={() => setDragId(category.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragId) void applyReorder(dragId, category.id);
                    }}
                    className={cn(
                      "border-t border-border",
                      dragId === category.id && "opacity-50",
                      !category.is_active && "bg-muted/30",
                    )}
                  >
                    <td className="p-2 text-muted-foreground">
                      <GripVertical className="size-4 cursor-grab" aria-hidden />
                    </td>
                    <td className="p-2">
                      {editingId === category.id ? (
                        <input
                          className={cn(ADMIN_FIELD_CLASS, "max-w-xs")}
                          value={editName}
                          autoFocus
                          onChange={(e) => setEditName(e.target.value)}
                          onBlur={() => void saveName(category)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void saveName(category);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                        />
                      ) : (
                        <button
                          type="button"
                          className="text-left font-medium hover:underline"
                          onClick={() => {
                            setEditingId(category.id);
                            setEditName(category.name);
                          }}
                        >
                          {category.name}
                        </button>
                      )}
                    </td>
                    <td className="p-2 tabular-nums text-muted-foreground">
                      {category.product_count}
                    </td>
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={category.is_active}
                        aria-label={`Категория ${category.name} активна`}
                        onChange={(e) =>
                          void toggleActive(category, e.target.checked)
                        }
                      />
                    </td>
                    <td className="p-2">
                      <button
                        type="button"
                        className={cn(
                          "rounded p-1 text-muted-foreground",
                          category.product_count > 0
                            ? "cursor-not-allowed opacity-40"
                            : "hover:bg-muted hover:text-destructive",
                        )}
                        title={
                          category.product_count > 0
                            ? "Сначала перенесите товары в другую категорию"
                            : "Удалить"
                        }
                        disabled={category.product_count > 0}
                        aria-label="Удалить категорию"
                        onClick={() => setDeleteTarget(category)}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <AdminConfirmDialog
        open={Boolean(deactivateTarget)}
        title="Деактивировать категорию?"
        description="Категория скроется из фильтра каталога. Товары останутся доступны по прямой ссылке."
        confirmLabel="Деактивировать"
        onCancel={() => setDeactivateTarget(null)}
        onConfirm={() => {
          if (!deactivateTarget) return;
          updateMutation.mutate(
            { categoryId: deactivateTarget.id, body: { is_active: false } },
            { onSettled: () => setDeactivateTarget(null) },
          );
        }}
      />

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить категорию?"
        description={`«${deleteTarget?.name ?? ""}» будет удалена безвозвратно.`}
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
