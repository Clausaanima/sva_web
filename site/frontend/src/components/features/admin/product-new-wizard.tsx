"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AdminFieldHint } from "@/components/features/admin/admin-field-hint";
import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";
import { ProductPhotosPanel } from "@/components/features/admin/product-photos-panel";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  ADMIN_FIELD_CLASS,
  productCreateSchema,
} from "@/lib/admin/content/product-schema";
import {
  useContentCategories,
  useCreateContentProduct,
} from "@/lib/admin/content/queries";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

export function ProductNewWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [packQuantity, setPackQuantity] = useState("25");
  const [packType, setPackType] = useState("пачка");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const { data: categories } = useContentCategories();
  const createMutation = useCreateContentProduct();

  async function createProduct() {
    setFieldError(null);
    setCreateError(null);

    const parsed = productCreateSchema.safeParse({
      name,
      category_id: categoryId,
      pack_quantity: packQuantity,
      pack_type: packType,
    });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Проверьте поля");
      return;
    }

    try {
      const product = await createMutation.mutateAsync(parsed.data);
      setCreatedId(product.id);
      setStep(2);
    } catch (e) {
      const message =
        e instanceof ApiError
          ? e.body.subcode === "PRODUCT_NAME_TAKEN"
            ? "Товар с таким названием уже есть. Проверьте список товаров."
            : e.body.message ?? e.message
          : "Не удалось создать товар";
      setCreateError(message);
    }
  }

  if (step === 2 && createdId) {
    return (
      <div className="space-y-6" data-testid="admin-product-new-wizard">
        <AdminPageHeader
          title="Новый товар — фото"
          description="Шаг 2 из 2. Можно пропустить и добавить фото позже."
        />
        <ProductPhotosPanel productId={createdId} productName={name} />
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => router.push(`/admin/content/products/${createdId}`)}>
            Открыть карточку
          </Button>
          <Link
            href="/admin/content/products"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Добавлю позже
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="admin-product-new-wizard">
      <AdminPageHeader
        title="Новый товар"
        description="Шаг 1 из 2 — основные поля. Используйте, если позиции ещё нет в 1С."
      />

      <AdminHowTo>
        <p>
          Название должно совпадать с будущей выгрузкой из 1С. Упаковка задаёт шаг
          заказа в корзине.
        </p>
      </AdminHowTo>

      <div className="grid max-w-xl gap-4">
        <div className="space-y-1">
          <label htmlFor="new-name" className="text-sm font-medium">
            Название *
          </label>
          <input
            id="new-name"
            className={ADMIN_FIELD_CLASS}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Как в 1С"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="new-category" className="text-sm font-medium">
            Категория *
          </label>
          <select
            id="new-category"
            className={ADMIN_FIELD_CLASS}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">Выберите…</option>
            {(categories ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="new-pack-qty" className="text-sm font-medium">
              Кол-во в упаковке *
            </label>
            <input
              id="new-pack-qty"
              type="number"
              min={1}
              className={ADMIN_FIELD_CLASS}
              value={packQuantity}
              onChange={(e) => setPackQuantity(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="new-pack-type" className="text-sm font-medium">
              Тип упаковки *
            </label>
            <input
              id="new-pack-type"
              className={ADMIN_FIELD_CLASS}
              value={packType}
              onChange={(e) => setPackType(e.target.value)}
            />
            <AdminFieldHint>пачка, пучок, упаковка…</AdminFieldHint>
          </div>
        </div>
      </div>

      {fieldError ? <p className="text-sm text-destructive">{fieldError}</p> : null}
      {createError ? <p className="text-sm text-destructive">{createError}</p> : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={() => void createProduct()}
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? "Создание…" : "Далее — фото"}
        </Button>
        <Link
          href="/admin/content/products"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Отмена
        </Link>
      </div>
    </div>
  );
}
