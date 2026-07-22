"use client";

import Link from "next/link";

import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { useContentOverview } from "@/lib/admin/content/queries";

function formatAuditAction(action: string): string {
  const map: Record<string, string> = {
    "content.product.create": "создание товара",
    "content.product.update": "изменение товара",
    "content.category.create": "создание категории",
    "content.category.update": "изменение категории",
    "content.category.delete": "удаление категории",
    "content.faq.create": "создание FAQ",
    "content.faq.update": "изменение FAQ",
    "content.faq.delete": "удаление FAQ",
    "content.image.upload": "загрузка фото",
    "content.image.reorder": "сортировка фото",
    "content.image.update": "изменение фото",
    "content.image.delete": "удаление фото",
    "content.banner.create": "создание баннера",
    "content.banner.update": "изменение баннера",
    "content.banner.delete": "удаление баннера",
    "content.seasonality.create": "создание поста сезонности",
    "content.seasonality.update": "изменение поста сезонности",
    "content.seasonality.delete": "удаление поста сезонности",
    "content.sync.1c.nomenclature": "импорт номенклатуры из 1С",
    "content.sync.1c.catalog": "импорт каталога из 1С",
  };
  return map[action] ?? action;
}

export function ContentOverviewView() {
  const { data, isLoading, isError } = useContentOverview();

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Загрузка…</p>;
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-destructive">
        Не удалось загрузить сводку контента. Проверьте backend и права доступа.
      </p>
    );
  }

  const widgets = [
    {
      label: "Товары без фото",
      value: data.products_without_photo,
      href: "/admin/content/products?has_photo=false",
    },
    {
      label: "Неактивные товары",
      value: data.products_inactive,
      href: "/admin/content/products?is_active=false",
    },
    {
      label: "FAQ черновики",
      value: data.faq_inactive_count,
      href: "/admin/content/faq?is_active=false",
    },
    {
      label: "Всего товаров",
      value: data.products_total,
      href: "/admin/content/products",
    },
  ];

  return (
    <div className="space-y-6" data-testid="admin-content-overview">
      <AdminPageHeader
        title="Обзор контента"
        description="Сводка по каталогу, фото и FAQ. Начните с товаров без фото — покупатели видят плейсхолдер."
      />

      <AdminHowTo>
        <p>
          Здесь сводка по состоянию каталога и быстрые ссылки. Начните с{" "}
          <strong>Товаров без фото</strong> — покупатели видят плейсхолдер. FAQ
          правьте в разделе <strong>Вопросы и ответы</strong>; изменения сразу на
          странице «Помощь».
        </p>
      </AdminHowTo>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {widgets.map((w) => (
          <Link
            key={w.href}
            href={w.href}
            className="rounded-xl border border-border p-4 transition-colors hover:bg-muted/30"
          >
            <p className="text-sm text-muted-foreground">{w.label}</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{w.value}</p>
          </Link>
        ))}
      </div>

      {data.recent_audit.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-medium">Последние правки</h2>
          <ul className="divide-y divide-border rounded-xl border border-border text-sm">
            {data.recent_audit.map((row, i) => (
              <li key={`${row.created_at}-${i}`} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  <span className="font-medium">{formatAuditAction(row.action)}</span>
                  {" — "}
                  <span className="text-muted-foreground">{row.target_label}</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {row.actor_username} ·{" "}
                  {new Date(row.created_at).toLocaleString("ru-RU")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/admin/content/products" className="underline">
          Все товары
        </Link>
        <Link href="/admin/content/categories" className="underline">
          Категории
        </Link>
        <Link href="/admin/content/faq" className="underline">
          Вопросы и ответы
        </Link>
        <Link href="/admin/content/banners" className="underline">
          Баннеры
        </Link>
        <Link href="/admin/content/home-stock" className="underline">
          Сегодня на складе
        </Link>
        <Link href="/admin/content/seasonality" className="underline">
          Сезонность
        </Link>
        <Link href="/admin/content/sync-1c" className="underline">
          Синхронизация 1С
        </Link>
        <Link href="/admin/content/help" className="underline">
          Инструкция
        </Link>
      </div>
    </div>
  );
}
