"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AdminProductListItem } from "@/lib/admin/content/api";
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
import { formatPackingLabel } from "@/lib/catalog/packing";
import { cn } from "@/lib/utils";

function photoStatusLabel(item: AdminProductListItem): string {
  if (item.photo_count === 0) {
    return "⚠ нет";
  }
  return "✓ есть";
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
    <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-border bg-muted/30">
      <ProductPhoto
        src={null}
        alt=""
        sizes="48px"
        className="rounded-lg"
      />
      {item.has_photo ? (
        <span
          className="absolute bottom-0 right-0 rounded-tl bg-background/90 px-1 text-[10px] text-muted-foreground"
          aria-hidden
        >
          {item.photo_count}
        </span>
      ) : null}
    </div>
  );
}

function ProductRow({ item }: { item: AdminProductListItem }) {
  const flags = productFlags(item);
  const href = `/admin/content/products/${item.id}`;

  return (
    <tr className="border-t border-border">
      <td className="p-2">
        <Link href={href} className="block">
          <ProductThumb item={item} />
        </Link>
      </td>
      <td className="p-2">
        <Link href={href} className="font-medium hover:underline">
          {item.name}
        </Link>
        {!item.is_active ? (
          <span className="ml-2 text-xs text-amber-700 dark:text-amber-400">
            неактивен
          </span>
        ) : null}
      </td>
      <td className="p-2 text-muted-foreground">{item.category_name ?? "—"}</td>
      <td className="p-2 whitespace-nowrap">
        {formatPackingLabel(item.pack_quantity, item.pack_type)}
      </td>
      <td className="p-2">{photoStatusLabel(item)}</td>
      <td className="p-2">
        {flags.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {flags.map((f) => (
              <span
                key={f}
                className="rounded-full bg-muted px-2 py-0.5 text-xs"
              >
                {f}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
    </tr>
  );
}

function ProductCard({ item }: { item: AdminProductListItem }) {
  const flags = productFlags(item);
  const href = `/admin/content/products/${item.id}`;

  return (
    <Link
      href={href}
      className="flex gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-muted/30"
    >
      <ProductThumb item={item} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium leading-snug">{item.name}</p>
        <p className="text-xs text-muted-foreground">
          {item.category_name ?? "Без категории"} ·{" "}
          {formatPackingLabel(item.pack_quantity, item.pack_type)}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span>{photoStatusLabel(item)}</span>
          {!item.is_active ? (
            <span className="text-amber-700 dark:text-amber-400">неактивен</span>
          ) : null}
          {flags.map((f) => (
            <span key={f} className="rounded-full bg-muted px-2 py-0.5">
              {f}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

export function ContentProductsListView() {
  const { filters, page, patchFilters, resetFilters, setPage } =
    useContentProductsFilters();
  const [searchDraft, setSearchDraft] = useState(() => filters.q);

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
    const timer = window.setTimeout(() => {
      if (searchDraft !== filters.q) {
        patchFilters({ q: searchDraft });
      }
    }, CATALOG_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchDraft, filters.q, patchFilters]);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = contentProductsPageCount(total);
  const from = total === 0 ? 0 : (page - 1) * CONTENT_PRODUCTS_PAGE_SIZE + 1;
  const to = Math.min(page * CONTENT_PRODUCTS_PAGE_SIZE, total);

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
          <li>Найдите товар по названию (как в 1С) или отфильтруйте категорию.</li>
          <li>Клик по строке откроет карточку. Зелёный плюс — новый товар.</li>
          <li>
            Колонка «Фото»: ✓ есть · ⚠ нет. Цены и остатки редактируются только в 1С.
          </li>
        </ol>
      </AdminHowTo>

      <div className="space-y-3 rounded-xl border border-border p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="min-w-0 flex-1 space-y-1">
            <span className="text-sm font-medium">Поиск</span>
            <input
              type="search"
              className="min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              placeholder="Название сорта, например Rose или Эустома"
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
                patchFilters({
                  hasPhoto: e.target.checked ? false : null,
                })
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
            Сбросить фильтры
          </button>
        </div>
      </div>

      {isError ? (
        <p className="text-sm text-destructive">Не удалось загрузить список товаров.</p>
      ) : null}

      {isLoading && !data ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : null}

      {data && items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm">
          <p className="text-muted-foreground">
            Товаров не найдено. Измените фильтры или добавьте позицию.
          </p>
          <Link
            href="/admin/content/products/new"
            className={cn(buttonVariants(), "mt-4 inline-flex")}
          >
            Добавить товар
          </Link>
        </div>
      ) : null}

      {items.length > 0 ? (
        <>
          <p className="text-xs text-muted-foreground">
            {from}–{to} из {total}
            {isFetching ? " · обновление…" : ""}
          </p>

          <div className="hidden overflow-x-auto rounded-xl border border-border md:block">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="w-14 p-2 font-medium" aria-label="Миниатюра" />
                  <th className="p-2 font-medium">Название</th>
                  <th className="p-2 font-medium">Категория</th>
                  <th className="p-2 font-medium">Упаковка</th>
                  <th className="p-2 font-medium">Статус фото</th>
                  <th className="p-2 font-medium">Флаги</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <ProductRow key={item.id} item={item} />
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 md:hidden">
            {items.map((item) => (
              <ProductCard key={item.id} item={item} />
            ))}
          </div>

          {pageCount > 1 ? (
            <nav
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
              aria-label="Страницы списка товаров"
            >
              <p className="text-xs text-muted-foreground">
                Страница {page} из {pageCount}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  aria-label="Предыдущая страница"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pageCount}
                  onClick={() => setPage(page + 1)}
                  aria-label="Следующая страница"
                >
                  <ChevronRight className="size-4" aria-hidden />
                </Button>
              </div>
            </nav>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
