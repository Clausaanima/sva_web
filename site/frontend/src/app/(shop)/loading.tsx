import { LoadingState } from "@/components/feedback/loading-state";

export default function ShopLoading() {
  return (
    <div className="px-3 py-8 md:px-4">
      <LoadingState
        title="Загружаем раздел"
        context="catalog"
        className="max-w-none border-0 bg-transparent py-10"
      />
    </div>
  );
}
