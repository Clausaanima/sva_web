import { z } from "zod";

export const productCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Введите название")
    .max(200, "Не более 200 символов"),
  category_id: z.string().uuid("Выберите категорию"),
  pack_quantity: z.coerce.number().int().min(1, "Минимум 1"),
  pack_type: z.string().trim().min(1, "Укажите тип упаковки"),
  color_name: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  description: z.string().max(2000).optional(),
  is_hit: z.boolean().optional(),
  is_new: z.boolean().optional(),
  is_seasonal: z.boolean().optional(),
});

export const productUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Введите название")
    .max(200, "Не более 200 символов"),
  category_id: z.string().uuid("Выберите категорию"),
  color_name: z.string().max(100),
  country: z.string().max(100),
  description: z.string().max(2000),
  vase_life_days: z.union([z.literal(""), z.coerce.number().int().min(0)]),
  pack_quantity: z.coerce.number().int().min(1, "Минимум 1"),
  pack_type: z.string().trim().min(1, "Укажите тип упаковки"),
  is_hit: z.boolean(),
  is_new: z.boolean(),
  is_seasonal: z.boolean(),
  is_active: z.boolean(),
});

export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

export const ADMIN_FIELD_CLASS =
  "box-border block min-h-10 w-full min-w-0 max-w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors [overflow-wrap:anywhere] focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PRODUCT_IMAGES = 12;
export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function isWebStubExternalId(externalId: string): boolean {
  return /^(xlsx-|seed-|ci-|cms-)/.test(externalId);
}
