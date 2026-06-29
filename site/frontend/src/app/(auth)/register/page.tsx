import Link from "next/link";

import { SvaFloraLogo } from "@/components/brand/sva-flora-logo";
import { RegisterView } from "@/components/features/auth/register-view";

export default function RegisterPage() {
  return (
    <main className="w-full py-4">
      <div className="mb-6 text-center">
        <Link href="/" className="inline-block" aria-label="На главную">
          <SvaFloraLogo width={140} height={36} className="mx-auto h-9" priority />
        </Link>
      </div>
      <RegisterView />
    </main>
  );
}
