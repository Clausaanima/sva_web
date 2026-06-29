export type OrderStatusCode =
  | "draft"
  | "sent_to_manager"
  | "preorder"
  | "approved"
  | "rejected"
  | "in_production"
  | "shipped"
  | "completed"
  | "canceled";

const STATUS_LABELS: Record<OrderStatusCode, string> = {
  draft: "Черновик",
  sent_to_manager: "У менеджера",
  preorder: "Предзаказ",
  approved: "Подтверждён",
  rejected: "Отклонён",
  in_production: "В производстве",
  shipped: "Отгружен",
  completed: "Завершён",
  canceled: "Отменён",
};

const STATUS_TONE: Record<
  OrderStatusCode,
  "default" | "success" | "warning" | "danger" | "muted"
> = {
  draft: "muted",
  sent_to_manager: "warning",
  preorder: "warning",
  approved: "success",
  rejected: "danger",
  in_production: "default",
  shipped: "default",
  completed: "success",
  canceled: "danger",
};

export function orderStatusLabel(status: string): string {
  return STATUS_LABELS[status as OrderStatusCode] ?? status;
}

export function orderStatusTone(
  status: string,
): "default" | "success" | "warning" | "danger" | "muted" {
  return STATUS_TONE[status as OrderStatusCode] ?? "default";
}

export function orderTypeLabel(orderType: string): string {
  return orderType === "preorder" ? "Предзаказ" : "Со склада";
}

export const ORDER_STATUS_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Все статусы" },
  ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
];
