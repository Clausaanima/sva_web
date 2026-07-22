import { Suspense } from "react";

import { AccessCodeSetupView } from "@/components/features/auth/access-code-setup-view";

export default function WelcomePage() {
  return (
    <main className="auth-page">
      <Suspense fallback={<p className="auth-page__lead">Загрузка…</p>}>
        <AccessCodeSetupView flow="welcome" />
      </Suspense>
    </main>
  );
}
