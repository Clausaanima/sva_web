"use client";

import { useEffect, useState } from "react";

import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import {
  profileErrorMessage,
  useUpdateMe,
  type UserProfileExtended,
} from "@/lib/profile/api";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full min-h-10 rounded-xl border border-muted-foreground/60 bg-background px-3 py-2 text-sm outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

type ProfileAccountSectionProps = {
  profile: UserProfileExtended | undefined;
  isLoading: boolean;
};

export function ProfileAccountSection({
  profile,
  isLoading,
}: ProfileAccountSectionProps) {
  const updateMe = useUpdateMe();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) {
      return;
    }
    setFullName(profile.full_name ?? "");
    setEmail(profile.email ?? "");
    setPhone(profile.phone ?? "");
  }, [profile]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    try {
      await updateMe.mutateAsync({
        full_name: fullName.trim() || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      setSaved(true);
    } catch (err) {
      setError(profileErrorMessage(err));
    }
  }

  if (isLoading) {
    return <LoadingState title="Данные" context="profile" compact />;
  }

  return (
    <section
      className="rounded-[var(--radius-lg)] border border-border p-4"
      data-testid="profile-account"
    >
      <h2 className="mb-1 text-lg font-medium">Личные данные</h2>
      <p className="mb-4 text-xs text-muted-foreground">
        Имя для входа и пароль меняются через администратора. Здесь — контакты для связи
        по заказам.
      </p>

      <form className="max-w-md space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="profile-username" className="mb-1 block text-sm text-muted-foreground">
            Имя для входа
          </label>
          <input
            id="profile-username"
            className={cn(inputClass, "bg-muted/30")}
            value={profile?.username ?? ""}
            disabled
            readOnly
          />
        </div>
        <div>
          <label htmlFor="profile-fullname" className="mb-1 block text-sm text-muted-foreground">
            ФИО
          </label>
          <input
            id="profile-fullname"
            className={inputClass}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            disabled={updateMe.isPending}
          />
        </div>
        <div>
          <label htmlFor="profile-email" className="mb-1 block text-sm text-muted-foreground">
            Электронная почта
          </label>
          <input
            id="profile-email"
            type="email"
            className={inputClass}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={updateMe.isPending}
          />
        </div>
        <div>
          <label htmlFor="profile-phone" className="mb-1 block text-sm text-muted-foreground">
            Телефон
          </label>
          <input
            id="profile-phone"
            type="tel"
            className={inputClass}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={updateMe.isPending}
          />
        </div>
        {profile?.roles?.length ? (
          <p className="text-xs text-muted-foreground">
            Роли: {profile.roles.join(", ")}
          </p>
        ) : null}
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {saved ? (
          <p className="text-sm text-[var(--accent-green)]" role="status">
            Сохранено
          </p>
        ) : null}
        <Button type="submit" disabled={updateMe.isPending} data-testid="profile-save">
          {updateMe.isPending ? "Сохранение…" : "Сохранить"}
        </Button>
      </form>
    </section>
  );
}
