"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { adminListUsers, type AdminUserListItem } from "@/lib/api/admin-api";

export function UsersListView() {
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [q, setQ] = useState("");
  const [pendingOnly, setPendingOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminListUsers({
      q: q || undefined,
      pending_activation: pendingOnly || undefined,
    })
      .then(setUsers)
      .catch(() => setError("Не удалось загрузить список"));
  }, [q, pendingOnly]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <input
          className="min-h-10 flex-1 rounded-xl border px-3 text-sm"
          placeholder="Поиск: логин, имя, email"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={pendingOnly}
            onChange={(e) => setPendingOnly(e.target.checked)}
          />
          Ждут активации
        </label>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted/50">
            <tr>
              <th className="p-2">Логин</th>
              <th className="p-2">Имя</th>
              <th className="p-2">Контрагенты</th>
              <th className="p-2">Статус</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="p-2">
                  <Link href={`/admin/users/${u.id}`} className="underline">
                    {u.username}
                  </Link>
                </td>
                <td className="p-2">{u.full_name ?? "—"}</td>
                <td className="p-2" title={u.clients_summary ?? undefined}>
                  {u.client_count === 0 && (
                    <span className="text-amber-700 dark:text-amber-400">нет</span>
                  )}
                  {u.client_count === 1 && (u.clients_summary ?? u.default_client_name ?? "—")}
                  {u.client_count > 1 && (
                    <span>
                      {u.client_count} шт. · {u.clients_summary ?? u.default_client_name}
                    </span>
                  )}
                </td>
                <td className="p-2">
                  {!u.is_approved && "Не одобрен"}
                  {u.is_approved && !u.password_set_at && "Ждёт активации"}
                  {u.password_set_at && "Активен"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
