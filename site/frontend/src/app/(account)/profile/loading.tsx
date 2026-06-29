import { LoadingState } from "@/components/feedback/loading-state";

export default function ProfileLoading() {
  return (
    <LoadingState
      title="Открываем кабинет"
      context="profile"
      className="max-w-none border-0 bg-transparent py-10"
    />
  );
}
