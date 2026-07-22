"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminConfirmDialog } from "@/components/features/admin/admin-confirm-dialog";
import { AdminFieldHint, AdminFieldLabel } from "@/components/features/admin/admin-field-hint";
import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { ProductPhotosPanel } from "@/components/features/admin/product-photos-panel";
import { ProductPromoBadges } from "@/components/features/catalog/product-promo-badges";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AdminProductDetail } from "@/lib/admin/content/api";
import {
  ADMIN_FIELD_CLASS,
  isWebStubExternalId,
  productUpdateSchema,
  type ProductUpdateInput,
} from "@/lib/admin/content/product-schema";
import {
  useContentCategories,
  useContentProduct,
  useUpdateContentProduct,
} from "@/lib/admin/content/queries";
import { formatPackingLabel } from "@/lib/catalog/packing";
import { formatPriceRub } from "@/lib/catalog/format";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type EditorTab = "main" | "photos" | "showcase" | "sync";

const TABS: { id: EditorTab; label: string }[] = [
  { id: "main", label: "Основное" },
  { id: "photos", label: "Фото" },
  { id: "showcase", label: "Витрина" },
  { id: "sync", label: "Синхронизация 1С" },
];

function detailToForm(product: AdminProductDetail): ProductUpdateInput {
  return {
    name: product.name,
    category_id: product.category_id ?? "",
    color_name: product.color_name ?? "",
    country: product.country ?? "",
    description: product.description ?? "",
    vase_life_days: product.vase_life_days ?? "",
    pack_quantity: product.pack_quantity,
    pack_type: product.pack_type ?? "пачка",
    is_hit: product.is_hit,
    is_new: product.is_new,
    is_seasonal: product.is_seasonal,
    is_active: product.is_active,
  };
}

function formToPatch(
  form: ProductUpdateInput,
  original: AdminProductDetail,
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  const vase =
    form.vase_life_days === "" ? null : Number(form.vase_life_days);

  if (form.name !== original.name) patch.name = form.name;
  if (form.category_id !== (original.category_id ?? "")) {
    patch.category_id = form.category_id;
  }
  if (form.color_name !== (original.color_name ?? "")) {
    patch.color_name = form.color_name || null;
  }
  if (form.country !== (original.country ?? "")) {
    patch.country = form.country || null;
  }
  if (form.description !== (original.description ?? "")) {
    patch.description = form.description || null;
  }
  const origVase = original.vase_life_days ?? null;
  if (vase !== origVase) patch.vase_life_days = vase;
  if (form.pack_quantity !== original.pack_quantity) {
    patch.pack_quantity = form.pack_quantity;
  }
  if (form.pack_type !== (original.pack_type ?? "пачка")) {
    patch.pack_type = form.pack_type;
  }
  if (form.is_hit !== original.is_hit) patch.is_hit = form.is_hit;
  if (form.is_new !== original.is_new) patch.is_new = form.is_new;
  if (form.is_seasonal !== original.is_seasonal) {
    patch.is_seasonal = form.is_seasonal;
  }
  if (form.is_active !== original.is_active) patch.is_active = form.is_active;
  return patch;
}

export function ProductEditorView({
  productId,
  embedded = false,
}: {
  productId: string;
  embedded?: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<EditorTab>("main");
  const [form, setForm] = useState<ProductUpdateInput | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const { data: product, isLoading, isError } = useContentProduct(productId);
  const { data: categories } = useContentCategories();
  const updateMutation = useUpdateContentProduct(productId);

  useEffect(() => {
    if (!product) return;
    setForm(detailToForm(product));
    // Синхронизация формы при загрузке / после сохранения (updated_at).
    // eslint-disable-next-line react-hooks/exhaustive-deps -- не сбрасывать при каждом ререндере product
  }, [product?.id, product?.updated_at]);

  const dirty = useMemo(() => {
    if (!product || !form) return false;
    return Object.keys(formToPatch(form, product)).length > 0;
  }, [form, product]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const patchField = useCallback(
    <K extends keyof ProductUpdateInput>(key: K, value: ProductUpdateInput[K]) => {
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
      setSaved(false);
      setFieldError(null);
      setSaveError(null);
    },
    [],
  );

  async function save() {
    if (!product || !form) return;
    setFieldError(null);
    setSaveError(null);

    const parsed = productUpdateSchema.safeParse(form);
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Проверьте поля");
      return;
    }

    const patch = formToPatch(parsed.data, product);
    if (Object.keys(patch).length === 0) {
      setSaved(true);
      return;
    }

    try {
      await updateMutation.mutateAsync(patch);
      setSaved(true);
    } catch (e) {
      const message =
        e instanceof ApiError
          ? e.body.subcode === "PRODUCT_NAME_TAKEN"
            ? "Товар с таким названием уже есть"
            : e.body.message ?? e.message
          : "Не удалось сохранить";
      setSaveError(message);
    }
  }

  function requestSave() {
    if (form && product && !form.is_active && product.is_active) {
      setDeactivateOpen(true);
      return;
    }
    void save();
  }

  if (isLoading || !form) {
    return <p className="text-sm text-muted-foreground">Загрузка карточки…</p>;
  }

  if (isError || !product) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-destructive">Товар не найден или нет доступа.</p>
        <Link
          href="/admin/content/products"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          К списку
        </Link>
      </div>
    );
  }

  const webStub = isWebStubExternalId(product.external_id_1c);
  const renameWarning =
    product.synced_from_1c && form.name.trim() !== product.name.trim();

  return (
    <div className={cn("min-w-0 max-w-full space-y-6", embedded && "space-y-4")} data-testid="admin-product-editor">
      {embedded ? (
        <div className="sticky top-0 z-10 -mx-1 flex min-w-0 flex-wrap items-start justify-between gap-3 border-b border-border bg-background/95 px-1 py-3 backdrop-blur-sm">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold leading-tight">{product.name}</h2>
            <p className="text-xs text-muted-foreground">
              Витрина и фото · цены из 1С
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href={`/catalog/${product.id}`}
              target="_blank"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              На сайте
            </Link>
            <Button
              type="button"
              size="sm"
              onClick={requestSave}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "…" : "Сохранить"}
            </Button>
          </div>
        </div>
      ) : (
        <AdminPageHeader
          title={product.name}
          description="Редактирование витринных полей и фото."
          actions={
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/catalog/${product.id}`}
                target="_blank"
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                Посмотреть на сайте
              </Link>
              <Button
                type="button"
                onClick={requestSave}
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? "Сохранение…" : "Сохранить"}
              </Button>
            </div>
          }
        />
      )}

      {saved ? (
        <p className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-sm" role="status">
          Сохранено.{" "}
          <Link href={`/catalog/${product.id}`} className="underline" target="_blank">
            Посмотреть на сайте
          </Link>
        </p>
      ) : null}
      {saveError ? (
        <p className="text-sm text-destructive" role="alert">
          {saveError}
        </p>
      ) : null}
      {dirty ? (
        <p className="text-xs text-muted-foreground">Есть несохранённые изменения</p>
      ) : null}

      <div className="flex gap-1 overflow-x-auto border-b border-border pb-px">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={cn(
              "shrink-0 rounded-t-lg px-4 py-2 text-sm transition-colors",
              tab === t.id
                ? "bg-muted font-medium"
                : "text-muted-foreground hover:text-foreground",
            )}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "main" ? (
        <div className="space-y-6">
          <AdminHowTo>
            <p>
              Проверьте название — оно должно совпадать с 1С, иначе фото и остатки не
              сойдутся. Категория влияет на фильтры в каталоге. После сохранения
              откройте «Посмотреть на сайте».
            </p>
          </AdminHowTo>

          {webStub ? (
            <p
              className="rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900"
              role="alert"
            >
              Позиция создана на сайте. Остатки и цены появятся после выгрузки из 1С.
              Пока заказ может быть недоступен.
            </p>
          ) : null}

          {renameWarning ? (
            <p
              className="rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900"
              role="alert"
            >
              Переименование позиции из 1С может нарушить связь с остатками. Меняйте
              название только при согласовании с учётом.
            </p>
          ) : null}

          {!product.has_photo ? (
            <p
              className="rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900"
              role="alert"
            >
              Нет фото — в каталоге показывается заглушка.{" "}
              <button
                type="button"
                className="underline"
                onClick={() => setTab("photos")}
              >
                Загрузить фото
              </button>
            </p>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1 md:col-span-2">
              <AdminFieldLabel
                htmlFor="name"
                label="Название"
                hint="Как в справочнике 1С"
              />
              <input
                id="name"
                className={ADMIN_FIELD_CLASS}
                value={form.name}
                onChange={(e) => patchField("name", e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="category" className="text-sm font-medium">
                Категория
              </label>
              <select
                id="category"
                className={ADMIN_FIELD_CLASS}
                value={form.category_id}
                onChange={(e) => patchField("category_id", e.target.value)}
              >
                <option value="">Выберите…</option>
                {(categories ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <AdminFieldHint>Группа в каталоге и фильтрах</AdminFieldHint>
            </div>

            <div className="space-y-1">
              <label htmlFor="color" className="text-sm font-medium">
                Гамма
              </label>
              <input
                id="color"
                className={ADMIN_FIELD_CLASS}
                value={form.color_name}
                onChange={(e) => patchField("color_name", e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="country" className="text-sm font-medium">
                Страна
              </label>
              <input
                id="country"
                className={ADMIN_FIELD_CLASS}
                value={form.country}
                onChange={(e) => patchField("country", e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="vase" className="text-sm font-medium">
                Стойкость (дней)
              </label>
              <input
                id="vase"
                type="number"
                min={0}
                className={ADMIN_FIELD_CLASS}
                value={form.vase_life_days}
                onChange={(e) =>
                  patchField(
                    "vase_life_days",
                    e.target.value as ProductUpdateInput["vase_life_days"],
                  )
                }
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pack_qty" className="text-sm font-medium">
                Упаковка: количество
              </label>
              <input
                id="pack_qty"
                type="number"
                min={1}
                className={ADMIN_FIELD_CLASS}
                value={form.pack_quantity}
                onChange={(e) =>
                  patchField("pack_quantity", Number(e.target.value))
                }
              />
              <AdminFieldHint>
                Шаг заказа на сайте. Для товаров «Азия» full-sync из 1С может
                перезаписать значение.
              </AdminFieldHint>
            </div>

            <div className="space-y-1">
              <label htmlFor="pack_type" className="text-sm font-medium">
                Тип упаковки
              </label>
              <input
                id="pack_type"
                className={ADMIN_FIELD_CLASS}
                value={form.pack_type}
                onChange={(e) => patchField("pack_type", e.target.value)}
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label htmlFor="description" className="text-sm font-medium">
                Описание
              </label>
              <textarea
                id="description"
                rows={5}
                maxLength={2000}
                className={cn(ADMIN_FIELD_CLASS, "min-h-[120px] py-2")}
                value={form.description}
                onChange={(e) => patchField("description", e.target.value)}
              />
              <AdminFieldHint>До 2000 символов, без HTML</AdminFieldHint>
            </div>

            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => patchField("is_active", e.target.checked)}
              />
              Активен (показывается в каталоге)
            </label>
          </div>

          {fieldError ? (
            <p className="text-sm text-destructive">{fieldError}</p>
          ) : null}
        </div>
      ) : null}

      {tab === "photos" ? (
        <ProductPhotosPanel productId={productId} productName={product.name} />
      ) : null}

      {tab === "showcase" ? (
        <div className="space-y-6">
          <AdminHowTo title="Витринные флаги">
            <p>Флаги влияют на бейджи и подборки на главной и в каталоге.</p>
          </AdminHowTo>

          <div className="space-y-3">
            {(
              [
                ["is_hit", "Хит", "Показывается в блоке «Хиты»"],
                ["is_new", "Новинка", "Блок «Новинки»"],
                ["is_seasonal", "Сезонный", "Фильтр и бейдж сезона"],
              ] as const
            ).map(([key, label, hint]) => (
              <label key={key} className="flex items-start gap-3 rounded-lg border border-border p-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={form[key]}
                  onChange={(e) => patchField(key, e.target.checked)}
                />
                <span>
                  <span className="font-medium">{label}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {hint}
                  </span>
                </span>
              </label>
            ))}
          </div>

          <div className="relative rounded-xl border border-border p-4">
            <p className="mb-3 text-xs text-muted-foreground">Превью бейджей</p>
            <div className="relative inline-block min-h-[4rem] min-w-[8rem] rounded-lg bg-muted/40">
              <ProductPromoBadges
                product={{ is_hit: form.is_hit, is_new: form.is_new }}
                className="relative"
              />
            </div>
          </div>
        </div>
      ) : null}

      {tab === "sync" ? (
        <div className="space-y-6">
          <p
            className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm"
            role="alert"
          >
            Цены и остатки редактируются в 1С. Здесь только просмотр.
          </p>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Упаковка</dt>
              <dd>
                {formatPackingLabel(product.pack_quantity, product.pack_type)}
              </dd>
            </div>
          </dl>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="p-2">Рост</th>
                  <th className="p-2">Размер</th>
                  <th className="p-2">Цена</th>
                  <th className="p-2">Остаток</th>
                  <th className="p-2">В пути</th>
                </tr>
              </thead>
              <tbody>
                {product.variants.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4 text-muted-foreground">
                      Нет вариантов
                    </td>
                  </tr>
                ) : (
                  product.variants.map((v) => (
                    <tr key={v.link_id} className="border-t border-border">
                      <td className="p-2">{v.growth_cm ?? "—"}</td>
                      <td className="p-2">{v.size ?? "—"}</td>
                      <td className="p-2">{formatPriceRub(v.price_rub)}</td>
                      <td className="p-2">{v.stock_quantity}</td>
                      <td className="p-2">{v.in_transit ? "да" : "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="sticky bottom-0 -mx-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={requestSave}
            disabled={updateMutation.isPending}
          >
            Сохранить
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/admin/content/products")}
          >
            К списку
          </Button>
        </div>
      </div>

      <AdminConfirmDialog
        open={deactivateOpen}
        title="Деактивировать товар?"
        description="Товар пропадёт из каталога для покупателей."
        confirmLabel="Деактивировать и сохранить"
        variant="danger"
        onCancel={() => setDeactivateOpen(false)}
        onConfirm={() => {
          setDeactivateOpen(false);
          void save();
        }}
      />
    </div>
  );
}
