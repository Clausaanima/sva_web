import { z } from "zod";

import {
  validateDeliveryDateIso,
  validateExpressDeliveryDateIso,
} from "./delivery-date";

export const DELIVERY_TYPES = [
  {
    value: "standard" as const,
    label: "Стандартная доставка",
    hint: "С завтрашнего дня, интервал на выбор",
  },
  {
    value: "express" as const,
    label: "Экспресс 2–3 часа",
    hint: "Сбор и доставка сегодня. Доплата согласуется с менеджером.",
  },
];

export const DELIVERY_SLOTS = [
  { value: "first_half" as const, label: "Первая половина дня (до 14:00)" },
  { value: "second_half" as const, label: "Вторая половина дня (после 14:00)" },
];

const baseCheckoutFields = {
  clientId: z.string().min(1, "Выберите контрагента"),
  deliveryDate: z.string().min(1, "Выберите дату доставки"),
  deliveryAddress: z
    .string()
    .trim()
    .min(3, "Укажите адрес доставки")
    .max(500, "Адрес слишком длинный"),
  comment: z.string().max(2000).optional(),
};

export const checkoutFormSchema = z
  .discriminatedUnion("deliveryType", [
    z
      .object({
        ...baseCheckoutFields,
        deliveryType: z.literal("standard"),
        deliverySlot: z.enum(["first_half", "second_half"], {
          message: "Выберите интервал доставки",
        }),
      })
      .superRefine((data, ctx) => {
        const dateCheck = validateDeliveryDateIso(data.deliveryDate);
        if (!dateCheck.ok) {
          ctx.addIssue({
            code: "custom",
            message: dateCheck.message,
            path: ["deliveryDate"],
          });
        }
      }),
    z
      .object({
        ...baseCheckoutFields,
        deliveryType: z.literal("express"),
      })
      .superRefine((data, ctx) => {
        const dateCheck = validateExpressDeliveryDateIso(data.deliveryDate);
        if (!dateCheck.ok) {
          ctx.addIssue({
            code: "custom",
            message: dateCheck.message,
            path: ["deliveryDate"],
          });
        }
      }),
  ]);

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export function validateCheckoutDeliveryDate(
  iso: string,
  deliveryType: "standard" | "express" = "standard",
): string | null {
  const result =
    deliveryType === "express"
      ? validateExpressDeliveryDateIso(iso)
      : validateDeliveryDateIso(iso);
  return result.ok ? null : result.message;
}
