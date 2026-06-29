import Link from "next/link";

import { SvaFloraLogo } from "@/components/brand/sva-flora-logo";
import { ForgotPasswordView } from "@/components/features/auth/forgot-password-view";

export default function ForgotPasswordPage() {
  return (
    <main className="w-full max-w-md">
      <Link href="/login" className="mb-6 inline-block" aria-label="К входу">
        <SvaFloraLogo width={140} height={36} className="h-9" priority />
      </Link>
      <ForgotPasswordView />
    </main>
  );
}
