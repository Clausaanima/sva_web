import Link from "next/link";
import { Suspense } from "react";

import { SvaFloraLogo } from "@/components/brand/sva-flora-logo";
import { AuthPageLinks } from "@/components/features/auth/auth-page-links";
import { LoginForm } from "@/components/features/auth/login-form";
import { LoadingState } from "@/components/feedback/loading-state";

export default function LoginPage() {
  return (
    <main className="w-full max-w-sm text-center">
      <SvaFloraLogo
        width={160}
        height={40}
        className="mx-auto mb-6 h-10"
        priority
      />
      <h1
        className="mb-2 text-2xl font-normal"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        Вход
      </h1>
      <p className="mb-6 text-sm text-muted-foreground">
        B2B-платформа SVA Flora Group
      </p>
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
      <AuthPageLinks className="mt-6 text-left" />
      <p className="mt-4 text-xs text-muted-foreground">
        <Link href="/" prefetch={false} className="underline hover:text-foreground">
          На главную
        </Link>
      </p>
    </main>
  );
}
