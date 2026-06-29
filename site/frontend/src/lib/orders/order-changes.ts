export type OrderChangeItem = {
  type?: string;
  item_name?: string | null;
  old_value?: string | null;
  new_value?: string | null;
  reason?: string | null;
};

const CHANGE_LABELS: Record<string, string> = {
  item_canceled: "Позиция отменена",
  qty_changed: "Изменено количество",
  price_changed: "Изменена цена",
  item_replaced: "Позиция заменена",
};

export function orderChangeLabel(type: string): string {
  return CHANGE_LABELS[type] ?? type;
}
