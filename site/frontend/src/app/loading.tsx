import { LoadingState } from "@/components/feedback/loading-state";

export default function RootLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <LoadingState
        title="Открываем SVA Flora"
        context="generic"
        data-testid="root-loading"
      />
    </main>
  );
}
