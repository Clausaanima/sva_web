"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  adminCreateUser,
  adminSearchClients,
  type ClientSearchItem,
} from "@/lib/api/admin-api";
import { formatAdminError } from "@/lib/api/admin-errors";
import { suggestUsernameFromFullName } from "@/lib/admin/suggest-username";
import { cn } from "@/lib/utils";

const fieldClass =
  "w-full min-h-10 rounded-xl border px-3 py-2 text-sm";

export function CreateUserView() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [approved, setApproved] = useState(true);
  const [issueCode, setIssueCode] = useState(true);
  const [clientQ, setClientQ] = useState("");
  const [hits, setHits] = useState<ClientSearchItem[]>([]);
  const [selected, setSelected] = useState<ClientSearchItem[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedIds = new Set(selected.map((s) => s.id));

  useEffect(() => {
    if (usernameTouched) {
      return;
    }
    const suggested = suggestUsernameFromFullName(fullName);
    if (suggested) {
      setUsername(suggested);
    }
  }, [fullName, usernameTouched]);

  async function search() {
    setSearchError(null);
    try {
      const rows = await adminSearchClients(clientQ.trim());
      setHits(rows.filter((r) => !selectedIds.has(r.id)));
    } catch {
      setSearchError("Поиск не удался");
      setHits([]);
    }
  }

  function toggleClient(c: ClientSearchItem) {
    if (selectedIds.has(c.id)) {
      setSelected((prev) => prev.filter((x) => x.id !== c.id));
    } else {
      setSelected((prev) => [...prev, c]);
    }
  }

  function applySuggestedUsername() {
    const suggested = suggestUsernameFromFullName(fullName);
    if (suggested) {
      setUsername(suggested);
      setUsernameTouched(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const created = await adminCreateUser({
        username: username.trim().toLowerCase(),
        full_name: fullName || undefined,
        email: email || undefined,
        phone: phone || undefined,
        is_approved: approved,
        client_ids: selected.map((s) => s.id),
        issue_code: issueCode,
      });
      router.push(`/admin/users/${created.id}`);
    } catch (e) {
      setError(formatAdminError(e, "Не удалось создать. Проверьте логин и email."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="max-w-lg space-y-4" onSubmit={submit}>
      <h1 className="text-xl font-semibold">Новый пользователь B2B</h1>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <label className="block text-sm">
        ФИО
        <input
          className={fieldClass}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Иванов Иван"
        />
      </label>
      <label className="block text-sm">
        Логин *
        <div className="mt-1 flex flex-wrap gap-2">
          <input
            className={cn(fieldClass, "min-w-[200px] flex-1")}
            required
            value={username}
            onChange={(e) => {
              setUsernameTouched(true);
              setUsername(e.target.value.toLowerCase());
            }}
            placeholder="ivanov_ivan"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!fullName.trim()}
            onClick={applySuggestedUsername}
          >
            Из ФИО
          </Button>
        </div>
        <span className="mt-1 block text-xs text-muted-foreground">
          Латиница, цифры, точка, дефис. Подставляется автоматически из ФИО.
        </span>
      </label>
      <label className="block text-sm">
        Email
        <input className={fieldClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="block text-sm">
        Телефон
        <input className={fieldClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      <fieldset className="space-y-2 rounded-xl border p-3">
        <legend className="text-sm font-medium px-1">
          Юрлица одного человека (можно несколько)
        </legend>
        <div className="flex gap-2">
          <input
            className={fieldClass}
            placeholder="ИНН, название или код 1С"
            value={clientQ}
            onChange={(e) => setClientQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), search())}
          />
          <Button type="button" variant="outline" onClick={search}>
            Найти
          </Button>
        </div>
        {searchError ? (
          <p className="text-sm text-destructive">{searchError}</p>
        ) : null}
        {selected.length > 0 && (
          <ul className="text-sm space-y-1 rounded-lg bg-muted/40 p-2">
            {selected.map((c, i) => (
              <li key={c.id} className="flex justify-between gap-2">
                <span>
                  {c.name}
                  {c.inn ? ` (${c.inn})` : ""}
                  {i === 0 && (
                    <span className="ml-1 text-xs text-muted-foreground">
                      — основной
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => toggleClient(c)}
                >
                  убрать
                </button>
              </li>
            ))}
          </ul>
        )}
        {hits.length > 0 && (
          <ul className="max-h-40 overflow-y-auto rounded-lg border text-sm divide-y">
            {hits.map((c) => (
              <li key={c.id} className="flex justify-between gap-2 px-2 py-1.5">
                <span>
                  {c.name}
                  {c.inn ? ` (${c.inn})` : ""}
                </span>
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => toggleClient(c)}
                >
                  добавить
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">
          Первый в списке станет основным контрагентом при входе.
        </p>
      </fieldset>
      <label className="flex gap-2 text-sm">
        <input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
        Одобрен
      </label>
      <label className="flex gap-2 text-sm">
        <input type="checkbox" checked={issueCode} onChange={(e) => setIssueCode(e.target.checked)} />
        Сразу выпустить ссылку приглашения
      </label>
      <Button type="submit" disabled={busy} data-testid="admin-create-user">
        {busy ? "Создание…" : "Создать"}
      </Button>
    </form>
  );
}
