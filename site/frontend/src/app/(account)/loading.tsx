import { LoadingState } from "@/components/feedback/loading-state";

export default function AccountLoading() {
  return (
    <div className="px-3 py-8 md:px-4">
      <LoadingState
        title="Открываем кабинет"
        context="profile"
        className="max-w-none border-0 bg-transparent py-10"
      />
    </div>
  );
}
