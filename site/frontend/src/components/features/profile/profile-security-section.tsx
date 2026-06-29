"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { logoutSession } from "@/lib/api/logout";

export function ProfileSecuritySection() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await logoutSession();
    router.replace("/login");
    router.refresh();
  }

  return (
    <section
      className="rounded-[var(--radius-lg)] border border-border p-4"
      data-testid="profile-security"
    >
      <h2 className="mb-2 text-lg font-medium">Безопасность</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Смена пароля выполняется через менеджера SVA. Здесь можно завершить
        сессию на этом устройстве.
      </p>
      <Button
        type="button"
        variant="outline"
        disabled={loading}
        onClick={() => void handleLogout()}
        data-testid="profile-logout"
      >
        {loading ? "Выход…" : "Выйти из кабинета"}
      </Button>
    </section>
  );
}
