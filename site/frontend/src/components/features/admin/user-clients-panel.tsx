"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  adminLinkClient,
  adminSearchClients,
  adminUnlinkClient,
  type AdminUserDetail,
  type ClientSearchItem,
} from "@/lib/api/admin-api";
import { formatAdminError } from "@/lib/api/admin-errors";

type Props = {
  userId: string;
  user: AdminUserDetail;
  onUpdated: (u: AdminUserDetail) => void;
};

export function UserClientsPanel({ userId, user, onUpdated }: Props) {
  const [clientQ, setClientQ] = useState("");
  const [hits, setHits] = useState<ClientSearchItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const linkedIds = new Set(user.clients.map((c) => c.id));

  async function search() {
    setError(null);
    try {
      const rows = await adminSearchClients(clientQ.trim());
      setHits(rows.filter((r) => !linkedIds.has(r.id)));
    } catch {
      setError("Поиск не удался");
    }
  }

  async function addClient(clientId: string, asDefault: boolean) {
    setBusy(true);
    setError(null);
    try {
      const updated = await adminLinkClient(userId, {
        client_id: clientId,
        is_default: asDefault,
      });
      onUpdated(updated);
      setHits((prev) => prev.filter((h) => h.id !== clientId));
    } catch (e) {
      setError(formatAdminError(e, "Не удалось привязать"));
    } finally {
      setBusy(false);
    }
  }

  async function setDefault(clientId: string) {
    setBusy(true);
    try {
      const updated = await adminLinkClient(userId, {
        client_id: clientId,
        is_default: true,
      });
      onUpdated(updated);
    } catch {
      setError("Не удалось сменить основного");
    } finally {
      setBusy(false);
    }
  }

  async function removeClient(clientId: string) {
    if (!confirm("Отвязать контрагента от пользователя?")) return;
    setBusy(true);
    try {
      const updated = await adminUnlinkClient(userId, clientId);
      onUpdated(updated);
    } catch {
      setError("Не удалось отвязать");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border p-4">
      <h2 className="font-medium">Юрлица (из 1С)</h2>
      <p className="text-xs text-muted-foreground">
        У одного логина может быть несколько контрагентов; каждое юрлицо — только за одним
        пользователем.
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}

      {user.clients.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Нет привязок — добавьте контрагента ниже.
        </p>
      ) : (
        <ul className="space-y-2">
          {user.clients.map((c) => (
            <li
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/30 px-3 py-2 text-sm"
            >
              <span>
                <span className="font-medium">{c.name}</span>
                {c.inn && <span className="text-muted-foreground"> · {c.inn}</span>}
                {c.is_default && (
                  <span className="ml-2 text-xs text-primary">основной</span>
                )}
              </span>
              <span className="flex gap-2">
                {!c.is_default && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => setDefault(c.id)}
                  >
                    Сделать основным
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => removeClient(c.id)}
                >
                  Отвязать
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 border-t pt-3">
        <p className="text-sm font-medium">Добавить контрагента</p>
        <div className="flex flex-wrap gap-2">
          <input
            className="min-h-10 flex-1 min-w-[180px] rounded-xl border px-3 text-sm"
            placeholder="ИНН, название или код 1С"
            value={clientQ}
            onChange={(e) => setClientQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), search())}
          />
          <Button type="button" variant="outline" disabled={busy} onClick={search}>
            Найти
          </Button>
        </div>
        {hits.length > 0 && (
          <ul className="max-h-48 overflow-y-auto rounded-lg border text-sm divide-y">
            {hits.map((h) => (
              <li
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span>
                  {h.name}
                  {h.inn ? ` (${h.inn})` : ""}
                </span>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    addClient(h.id, user.clients.length === 0)
                  }
                >
                  Привязать
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
