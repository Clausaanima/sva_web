"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { adminListClients, type AdminClientListItem } from "@/lib/api/admin-api";

export function ClientsListView() {
  const searchParams = useSearchParams();
  const [clients, setClients] = useState<AdminClientListItem[]>([]);
  const [q, setQ] = useState("");
  const [unlinkedOnly, setUnlinkedOnly] = useState(
    searchParams.get("unlinked") === "1",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminListClients({
      q: q || undefined,
      unlinked_only: unlinkedOnly || undefined,
    })
      .then(setClients)
      .catch(() => setError("Не удалось загрузить контрагентов"));
  }, [q, unlinkedOnly]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="min-h-10 flex-1 min-w-[200px] rounded-xl border px-3 text-sm"
          placeholder="Поиск: название, ИНН, код 1С"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm whitespace-nowrap">
          <input
            type="checkbox"
            checked={unlinkedOnly}
            onChange={(e) => setUnlinkedOnly(e.target.checked)}
          />
          Только без пользователя
        </label>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <p className="text-xs text-muted-foreground">
        Синхронизация из 1С. Один логин B2B — несколько юрлиц; одно юрлицо — один логин.
        Привязку делайте в карточке пользователя.
      </p>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted/50">
            <tr>
              <th className="p-2">Название</th>
              <th className="p-2">ИНН</th>
              <th className="p-2">Код 1С</th>
              <th className="p-2">Логин B2B</th>
            </tr>
          </thead>
          <tbody>
            {clients.length === 0 && (
              <tr>
                <td colSpan={4} className="p-4 text-muted-foreground">
                  Нет записей по фильтру
                </td>
              </tr>
            )}
            {clients.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="p-2 font-medium">{c.name}</td>
                <td className="p-2">{c.inn ?? "—"}</td>
                <td className="p-2 font-mono text-xs">{c.external_id_1c}</td>
                <td className="p-2">
                  {c.user_count === 0 ? (
                    <span className="text-amber-700 dark:text-amber-400">
                      не привязан
                    </span>
                  ) : c.user_count === 1 ? (
                    <span>{c.linked_usernames ?? "—"}</span>
                  ) : (
                    <span
                      className="text-amber-700 dark:text-amber-400"
                      title={c.linked_usernames ?? undefined}
                    >
                      ⚠ несколько логинов ({c.user_count}): {c.linked_usernames}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Нужно выдать доступ?{" "}
        <Link href="/admin/users/new" className="underline">
          Создайте пользователя
        </Link>{" "}
        и привяжите один или несколько контрагентов.
      </p>
    </div>
  );
}
