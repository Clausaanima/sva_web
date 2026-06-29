import { LoadingState } from "@/components/feedback/loading-state";

export default function OrdersLoading() {
  return (
    <LoadingState
      title="Собираем историю заказов"
      context="orders"
      className="max-w-none border-0 bg-transparent py-10"
    />
  );
}
