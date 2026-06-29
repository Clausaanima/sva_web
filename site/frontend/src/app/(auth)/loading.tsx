import { LoadingState } from "@/components/feedback/loading-state";

export default function AuthLoading() {
  return (
    <LoadingState
      title="Готовим вход"
      context="login"
      className="max-w-none border-0 bg-transparent py-8"
    />
  );
}
