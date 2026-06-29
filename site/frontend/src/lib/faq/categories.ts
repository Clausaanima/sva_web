/** Согласовано с `FaqRepository` в backend. */
export const FAQ_CATEGORY_ORDER = [
  "access",
  "catalog",
  "orders",
  "payment",
  "support",
] as const;

export const FAQ_CATEGORY_TITLES: Record<string, string> = {
  access: "Доступ в кабинет",
  catalog: "Каталог и товары",
  orders: "Заказы и доставка",
  payment: "Оплата и документы",
  support: "Поддержка",
};

export function faqCategoryTitle(categoryId: string): string {
  return FAQ_CATEGORY_TITLES[categoryId] ?? categoryId;
}

export function faqCategorySortKey(categoryId: string): number {
  const idx = FAQ_CATEGORY_ORDER.indexOf(
    categoryId as (typeof FAQ_CATEGORY_ORDER)[number],
  );
  return idx >= 0 ? idx : FAQ_CATEGORY_ORDER.length;
}
