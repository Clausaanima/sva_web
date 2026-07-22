import { Suspense } from "react";

import { AuthPageLinks } from "@/components/features/auth/auth-page-links";
import { LoginForm } from "@/components/features/auth/login-form";
import { LoadingState } from "@/components/feedback/loading-state";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <h1 className="auth-page__title">Вход</h1>
      <Suspense
        fallback={
          <LoadingState
            title="Готовим вход"
            context="login"
            compact
            className="border-0 bg-transparent py-4"
          />
        }
      >
        <LoginForm />
      </Suspense>
      <AuthPageLinks />
    </main>
  );
}
