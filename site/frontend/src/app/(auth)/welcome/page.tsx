import { Suspense } from "react";

import { FirstLoginView } from "@/components/features/auth/first-login-view";

export default function WelcomePage() {
  return (
    <div className="space-y-2 text-center">
      <h1 className="text-xl font-semibold tracking-tight">Первый вход</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Загрузка…</p>}>
        <FirstLoginView />
      </Suspense>
    </div>
  );
}
