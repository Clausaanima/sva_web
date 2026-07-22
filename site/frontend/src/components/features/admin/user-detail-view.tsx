"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  adminGetUser,
  adminIssueCode,
  adminListTemplates,
  adminPreviewMessage,
  adminResetPassword,
  adminUpdateUser,
  type AdminUserDetail,
} from "@/lib/api/admin-api";

import { UserClientsPanel } from "./user-clients-panel";
import { UserManagersPanel } from "./user-managers-panel";

const fieldClass =
  "w-full min-h-10 rounded-xl border px-3 py-2 text-sm";

type Props = { userId: string };

export function UserDetailView({ userId }: Props) {
  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [templates, setTemplates] = useState<{ id: string; title: string }[]>([]);
  const [templateId, setTemplateId] = useState("first_access");
  const [message, setMessage] = useState("");
  const [lastCode, setLastCode] = useState<string | null>(null);
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    adminGetUser(userId)
      .then((u) => {
        setUser(u);
        if (u.issued_access_code) setLastCode(u.issued_access_code);
        if (u.issued_invite_url) setLastInviteUrl(u.issued_invite_url);
      })
      .catch(() => setError("Не удалось загрузить карточку"));
  }, [userId]);

  useEffect(() => {
    load();
    adminListTemplates().then(setTemplates);
  }, [load]);

  async function saveProfile() {
    if (!user) return;
    setBusy(true);
    try {
      const updated = await adminUpdateUser(userId, {
        full_name: user.full_name ?? undefined,
        email: user.email ?? undefined,
        phone: user.phone ?? undefined,
        is_approved: user.is_approved,
      });
      setUser(updated);
    } catch {
      setError("Ошибка сохранения");
    } finally {
      setBusy(false);
    }
  }

  async function issueCode(purpose: string) {
    setBusy(true);
    try {
      const issued = await adminIssueCode(userId, purpose);
      setLastCode(issued.access_code);
      setLastInviteUrl(issued.invite_url);
      const tpl = purpose === "password_reset" ? "password_reset" : "first_access";
      setTemplateId(tpl);
      await refreshMessage(issued.access_code, tpl);
    } catch {
      setError("Не удалось выпустить код");
    } finally {
      setBusy(false);
    }
  }

  async function resetPwd() {
    setBusy(true);
    try {
      const issued = await adminResetPassword(userId);
      setLastCode(issued.access_code);
      setLastInviteUrl(issued.invite_url);
      setTemplateId("password_reset");
      await refreshMessage(issued.access_code, "password_reset");
      load();
    } catch {
      setError("Не удалось сбросить пароль");
    } finally {
      setBusy(false);
    }
  }

  async function refreshMessage(code?: string, tpl?: string) {
    const text = await adminPreviewMessage({
      template_id: tpl ?? templateId,
      user_id: userId,
      access_code: code ?? lastCode ?? undefined,
    });
    setMessage(text);
  }

  function copyText(text: string) {
    void navigator.clipboard.writeText(text);
  }

  if (!user) {
    return <p className="text-sm text-muted-foreground">Загрузка…</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Пользователь: {user.username}</h1>
      {error && <p className="text-sm text-destructive">{error}</p>}

      <section className="space-y-3 rounded-xl border p-4">
        <h2 className="font-medium">Учётная запись</h2>
        <label className="block text-sm">
          ФИО
          <input
            className={fieldClass}
            value={user.full_name ?? ""}
            onChange={(e) => setUser({ ...user, full_name: e.target.value })}
          />
        </label>
        <label className="block text-sm">
          Email
          <input
            className={fieldClass}
            value={user.email ?? ""}
            onChange={(e) => setUser({ ...user, email: e.target.value })}
          />
        </label>
        <label className="block text-sm">
          Телефон
          <input
            className={fieldClass}
            value={user.phone ?? ""}
            onChange={(e) => setUser({ ...user, phone: e.target.value })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={user.is_approved}
            onChange={(e) => setUser({ ...user, is_approved: e.target.checked })}
          />
          Одобрен
        </label>
        <Button onClick={saveProfile} disabled={busy}>
          Сохранить
        </Button>
        <p className="text-xs text-muted-foreground">
          {user.password_set_at ? "Пароль задан" : "Пароль не активирован"}
        </p>
      </section>

      <UserClientsPanel
        userId={userId}
        user={user}
        onUpdated={(u) => {
          setUser(u);
          if (u.issued_access_code) setLastCode(u.issued_access_code);
          if (u.issued_invite_url) setLastInviteUrl(u.issued_invite_url);
        }}
      />

      <UserManagersPanel
        userId={userId}
        user={user}
        onUpdated={(u) => {
          setUser(u);
          if (u.issued_access_code) setLastCode(u.issued_access_code);
          if (u.issued_invite_url) setLastInviteUrl(u.issued_invite_url);
        }}
      />

      <section className="space-y-3 rounded-xl border p-4">
        <h2 className="font-medium">Доступ клиенту</h2>
        <p className="text-xs text-muted-foreground">
          Отправьте клиенту персональную ссылку — на странице он увидит привязанные
          юрлица и задаст пароль. Код — запасной вариант, если ссылка не открывается.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={busy}
            data-testid="admin-issue-code"
            onClick={() => issueCode("first_access")}
          >
            Ссылка первого входа
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            data-testid="admin-reset-password"
            onClick={resetPwd}
          >
            Ссылка сброса пароля
          </Button>
        </div>
        {lastInviteUrl && (
          <div className="space-y-1 rounded-lg bg-muted/30 p-3 text-sm">
            <p className="font-medium">Персональная ссылка</p>
            <p className="break-all font-mono text-xs">{lastInviteUrl}</p>
            <button
              type="button"
              className="underline"
              onClick={() => copyText(lastInviteUrl)}
            >
              Копировать ссылку
            </button>
          </div>
        )}
        {lastCode && (
          <p className="text-sm font-mono">
            Код: {lastCode}{" "}
            <button type="button" className="underline" onClick={() => copyText(lastCode)}>
              копировать
            </button>
          </p>
        )}
        <div className="flex gap-2 items-center">
          <select
            className="rounded border px-2 py-1 text-sm"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
          <Button variant="outline" size="sm" onClick={() => refreshMessage()}>
            Обновить текст
          </Button>
          <Button
            size="sm"
            data-testid="admin-copy-message"
            onClick={() => copyText(message)}
          >
            Копировать сообщение
          </Button>
        </div>
        <textarea
          className="w-full min-h-[200px] rounded-xl border p-3 text-sm font-sans"
          readOnly
          value={message}
        />
      </section>
    </div>
  );
}
