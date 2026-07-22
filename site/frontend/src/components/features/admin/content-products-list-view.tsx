"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { AdminListPagination } from "@/components/features/admin/primitives/admin-list-pagination";
import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  bulkUpdateContentProducts,
  type AdminProductListItem,
} from "@/lib/admin/content/api";
import {
  CONTENT_PRODUCTS_PAGE_SIZE,
  contentProductsPageCount,
  contentProductsQueryParams,
} from "@/lib/admin/content/products-filters";
import {
  useContentCategories,
  useContentProducts,
} from "@/lib/admin/content/queries";
import { useContentProductsFilters } from "@/lib/admin/content/use-content-products-filters";
import { CATALOG_SEARCH_DEBOUNCE_MS } from "@/lib/catalog/search-debounce";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { formatPackingLabel } from "@/lib/catalog/packing";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type ContentProductsListViewProps = {
  variant?: "page" | "split";
};

function photoStatusLabel(item: AdminProductListItem): string {
  if (item.photo_count === 0) {
    return "Нет фото";
  }
  return `${item.photo_count} фото`;
}

function productFlags(item: AdminProductListItem): string[] {
  const flags: string[] = [];
  if (item.is_hit) flags.push("Хит");
  if (item.is_new) flags.push("Новинка");
  if (item.is_seasonal) flags.push("Сезон");
  return flags;
}

function ProductThumb({ item }: { item: AdminProductListItem }) {
  return (
    <div className="relative size-10 shrink-0 overflow-hidden rounded-md border border-border bg-muted/30">
      <ProductPhoto src={null} alt="" sizes="40px" className="rounded-md" />
      {item.has_photo ? (
        <span
          className="absolute bottom-0 right-0 rounded-tl bg-background/90 px-0.5 text-[9px] text-muted-foreground"
          aria-hidden
        >
          {item.photo_count}
        </span>
      ) : null}
    </div>
  );
}

function ProductRow({
  item,
  compact,
  selected,
  checked,
  onToggleCheck,
}: {
  item: AdminProductListItem;
  compact?: boolean;
  selected?: boolean;
  checked?: boolean;
  onToggleCheck?: (id: string) => void;
}) {
  const flags = productFlags(item);
  const href = `/admin/content/products/${item.id}`;

  return (
    <tr
      className={cn(
        "border-t border-border transition-colors",
        selected && "bg-primary/8",
        !item.is_active && "opacity-80",
      )}
    >
      {onToggleCheck ? (
        <td className="w-8 p-1.5">
          <input
            type="checkbox"
            className="size-4"
            checked={checked}
            aria-label={`Выбрать ${item.name}`}
            onChange={() => onToggleCheck(item.id)}
            onClick={(e) => e.stopPropagation()}
          />
        </td>
      ) : null}
      <td className="p-1.5">
        <Link href={href} className="block">
          <ProductThumb item={item} />
        </Link>
      </td>
      <td className="min-w-0 p-1.5">
        <Link
          href={href}
          className={cn(
            "block font-medium hover:underline",
            selected && "text-primary",
          )}
        >
          <span className="line-clamp-2 leading-snug">{item.name}</span>
        </Link>
        {!item.is_active ? (
          <span className="text-[10px] text-amber-700">неактивен</span>
        ) : null}
      </td>
      {!compact ? (
        <>
          <td className="hidden p-1.5 text-muted-foreground xl:table-cell">
            {item.category_name ?? "—"}
          </td>
          <td className="hidden p-1.5 whitespace-nowrap lg:table-cell">
            {formatPackingLabel(item.pack_quantity, item.pack_type)}
          </td>
          <td className="p-1.5 text-center">{photoStatusLabel(item)}</td>
          <td className="hidden p-1.5 md:table-cell">
            {flags.length > 0 ? (
              <div className="flex flex-wrap gap-0.5">
                {flags.map((f) => (
                  <span
                    key={f}
                    className="rounded-full bg-muted px-1.5 py-0.5 text-[10px]"
                  >
                    {f}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </td>
        </>
      ) : (
        <td className="p-1.5 text-xs text-muted-foreground">
          {item.category_name ?? "—"}
        </td>
      )}
    </tr>
  );
}

export function ContentProductsListView({
  variant = "page",
}: ContentProductsListViewProps) {
  const split = variant === "split";
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const activeProductId = pathname.match(
    /^\/admin\/content\/products\/([^/]+)$/,
  )?.[1];

  const { filters, page, patchFilters, resetFilters, setPage } =
    useContentProductsFilters();
  const [searchDraft, setSearchDraft] = useState(() => filters.q);
  const debouncedSearchDraft = useDebouncedValue(
    searchDraft,
    CATALOG_SEARCH_DEBOUNCE_MS,
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkCategoryId, setBulkCategoryId] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const queryParams = useMemo(
    () => contentProductsQueryParams(filters, page),
    [filters, page],
  );

  const { data, isLoading, isError, isFetching } = useContentProducts(queryParams);
  const { data: categories } = useContentCategories();

  useEffect(() => {
    setSearchDraft(filters.q);
  }, [filters.q]);

  useEffect(() => {
    if (debouncedSearchDraft !== filters.q) {
      patchFilters({ q: debouncedSearchDraft });
    }
  }, [debouncedSearchDraft, filters.q, patchFilters]);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [page, filters]);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = contentProductsPageCount(total);
  const from = total === 0 ? 0 : (page - 1) * CONTENT_PRODUCTS_PAGE_SIZE + 1;
  const to = Math.min(page * CONTENT_PRODUCTS_PAGE_SIZE, total);
  const pageIds = items.map((i) => i.id);
  const allOnPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
  const someSelected = selectedIds.size > 0;

  function toggleCheck(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllOnPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        pageIds.forEach((id) => next.delete(id));
      } else {
        pageIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }

  async function runBulk(
    patch: Parameters<typeof bulkUpdateContentProducts>[1],
  ) {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    setBulkBusy(true);
    setBulkError(null);
    try {
      const result = await bulkUpdateContentProducts(ids, patch);
      if (result.updated < result.requested) {
        setBulkError(`Обновлено ${result.updated} из ${result.requested}`);
      }
      await queryClient.invalidateQueries({ queryKey: ["admin", "content", "products"] });
      setSelectedIds(new Set());
    } catch (e) {
      setBulkError(
        e instanceof ApiError ? e.body.message ?? e.message : "Не удалось применить",
      );
    } finally {
      setBulkBusy(false);
    }
  }

  const listBody = (
    <div
      className={cn(
        items.length > 0 && "flex min-h-0 flex-1 flex-col",
      )}
    >
      {someSelected ? (
        <div
          className="space-y-2 border-b border-border bg-muted/40 px-3 py-2"
          data-testid="admin-products-bulk-bar"
        >
          <p className="text-xs font-medium">
            Выбрано: {selectedIds.size}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkBusy}
              onClick={() => void runBulk({ is_active: true })}
            >
              Включить
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkBusy}
              onClick={() => void runBulk({ is_active: false })}
            >
              Отключить
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkBusy}
              onClick={() => void runBulk({ is_hit: true })}
            >
              Хит
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkBusy}
              onClick={() => void runBulk({ is_new: true })}
            >
              Новинка
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkBusy}
              onClick={() => void runBulk({ is_hit: false })}
            >
              Снять хит
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkBusy}
              onClick={() => void runBulk({ is_new: false })}
            >
              Снять новинку
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              className="min-h-8 max-w-[10rem] rounded-md border border-border bg-background px-2 text-xs"
              value={bulkCategoryId}
              onChange={(e) => setBulkCategoryId(e.target.value)}
            >
              <option value="">Категория…</option>
              {(categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkBusy || !bulkCategoryId}
              onClick={() =>
                void runBulk({ category_id: bulkCategoryId })
              }
            >
              Применить
            </Button>
            <button
              type="button"
              className="text-xs text-muted-foreground underline-offset-2 hover:underline"
              onClick={() => setSelectedIds(new Set())}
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
        <p className="px-3 py-2 text-sm text-destructive">
          Не удалось загрузить список.
        </p>
      ) : null}

      {isLoading && !data ? (
        <p className="px-3 py-4 text-sm text-muted-foreground">Загрузка…</p>
      ) : null}

      {data && items.length === 0 ? (
        <div className="p-6 text-center text-sm text-muted-foreground">
          Товаров не найдено.
        </div>
      ) : null}

      {items.length > 0 ? (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {isFetching ? (
              <p className="border-b border-border px-3 py-1 text-[10px] text-muted-foreground">
                Обновление…
              </p>
            ) : null}
            <table className="w-full table-fixed text-left text-xs">
              <thead className="bg-muted/50 text-[10px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="w-8 p-1.5">
                    <input
                      type="checkbox"
                      className="size-4"
                      checked={allOnPageSelected}
                      aria-label="Выбрать все на странице"
                      onChange={toggleAllOnPage}
                    />
                  </th>
                  <th className="w-10 p-1.5" aria-label="Фото" />
                  <th className="p-1.5 font-medium">Название</th>
                  {split ? (
                    <th className="p-1.5 font-medium">Кат.</th>
                  ) : (
                    <>
                      <th className="hidden p-1.5 font-medium xl:table-cell">
                        Категория
                      </th>
                      <th className="hidden p-1.5 font-medium lg:table-cell">
                        Упак.
                      </th>
                      <th className="p-1.5 font-medium">Фото</th>
                      <th className="hidden p-1.5 font-medium md:table-cell">
                        Флаги
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <ProductRow
                    key={item.id}
                    item={item}
                    compact={split}
                    selected={activeProductId === item.id}
                    checked={selectedIds.has(item.id)}
                    onToggleCheck={toggleCheck}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <AdminListPagination
            page={page}
            pageCount={pageCount}
            total={total}
            from={from}
            to={to}
            onPageChange={setPage}
            compact={split}
            className="shrink-0"
          />
        </>
      ) : null}
    </div>
  );

  if (split) {
    return (
      <div
        className="flex h-full min-h-0 flex-col"
        data-testid="admin-content-products-list"
      >
        <div className="shrink-0 space-y-2 border-b border-border p-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-base font-semibold">Товары</h1>
            <Link
              href="/admin/content/products/new"
              className={cn(buttonVariants({ size: "sm" }), "gap-1")}
              aria-label="Добавить товар"
            >
              <Plus className="size-4" />
            </Link>
          </div>
          <input
            type="search"
            className="min-h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm"
            placeholder="Поиск…"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <select
              className="min-h-8 flex-1 rounded-md border border-border bg-background px-2 text-xs"
              value={filters.category}
              onChange={(e) => patchFilters({ category: e.target.value })}
            >
              <option value="">Все категории</option>
              {(categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1 text-[10px]">
              <input
                type="checkbox"
                checked={filters.hasPhoto === false}
                onChange={(e) =>
                  patchFilters({ hasPhoto: e.target.checked ? false : null })
                }
              />
              Без фото
            </label>
            <label className="flex items-center gap-1 text-[10px]">
              <input
                type="checkbox"
                checked={filters.inactive}
                onChange={(e) => patchFilters({ inactive: e.target.checked })}
              />
              Неакт.
            </label>
          </div>
        </div>
        {listBody}
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="admin-content-products-list">
      <AdminPageHeader
        title="Товары"
        description="Каталог для сайта. Цены и остатки приходят из 1С и здесь не редактируются."
        actions={
          <Link
            href="/admin/content/products/new"
            className={cn(buttonVariants(), "gap-1.5")}
          >
            <Plus className="size-4" aria-hidden />
            Добавить товар
          </Link>
        }
      />

      <AdminHowTo>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Список слева, карточка справа — без лишних переходов.</li>
          <li>Чекбоксы — групповое включение, категория, флаги витрины.</li>
          <li>Цены и остатки редактируются только в 1С.</li>
        </ol>
      </AdminHowTo>

      <div className="space-y-3 rounded-xl border border-border p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="min-w-0 flex-1 space-y-1">
            <span className="text-sm font-medium">Поиск</span>
            <input
              type="search"
              className="min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              placeholder="Название сорта"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
            />
          </label>
          <label className="w-full space-y-1 sm:w-48">
            <span className="text-sm font-medium">Категория</span>
            <select
              className="min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              value={filters.category}
              onChange={(e) => patchFilters({ category: e.target.value })}
            >
              <option value="">Все категории</option>
              {(categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={filters.hasPhoto === false}
              onChange={(e) =>
                patchFilters({ hasPhoto: e.target.checked ? false : null })
              }
            />
            Без фото
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={filters.isHit}
              onChange={(e) => patchFilters({ isHit: e.target.checked })}
            />
            Только хиты
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={filters.isNew}
              onChange={(e) => patchFilters({ isNew: e.target.checked })}
            />
            Только новинки
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={filters.inactive}
              onChange={(e) => patchFilters({ inactive: e.target.checked })}
            />
            Неактивные
          </label>
          <button
            type="button"
            className="text-muted-foreground underline-offset-4 hover:underline"
            onClick={resetFilters}
          >
            Сбросить
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="flex min-h-[16rem] flex-col">{listBody}</div>
      </div>
    </div>
  );
}
