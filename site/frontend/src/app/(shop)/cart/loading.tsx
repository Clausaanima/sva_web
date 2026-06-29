import { LoadingState } from "@/components/feedback/loading-state";

export default function CartLoading() {
  return (
    <LoadingState
      title="Сверяем корзину"
      context="cart"
      className="max-w-none border-0 bg-transparent py-10"
    />
  );
}
