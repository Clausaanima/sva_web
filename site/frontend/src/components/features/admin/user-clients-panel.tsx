"use client";

import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  adminLinkClient,
  adminSearchClients,
  adminUnlinkClient,
  type AdminUserDetail,
  type ClientSearchItem,
} from "@/lib/api/admin-api";
import { formatAdminError } from "@/lib/api/admin-errors";
import { CATALOG_SEARCH_DEBOUNCE_MS } from "@/lib/catalog/search-debounce";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";

type Props = {
  userId: string;
  user: AdminUserDetail;
  onUpdated: (u: AdminUserDetail) => void;
};

export function UserClientsPanel({ userId, user, onUpdated }: Props) {
  const [clientQ, setClientQ] = useState("");
  const debouncedQ = useDebouncedValue(clientQ, CATALOG_SEARCH_DEBOUNCE_MS);
  const [hits, setHits] = useState<ClientSearchItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const linkedIds = useMemo(
    () => new Set(user.clients.map((c) => c.id)),
    [user.clients],
  );

  useEffect(() => {
    const query = debouncedQ.trim();
    if (query.length < 2) {
      setHits([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    void adminSearchClients(query)
      .then((rows) => {
        if (!cancelled) {
          setHits(rows.filter((r) => !linkedIds.has(r.id)));
        }
      })
      .catch(() => {
        if (!cancelled) setError("Поиск не удался");
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQ, linkedIds]);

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
        пользователем. Сначала загрузите контрагентов через синхронизацию 1С.
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}

      {user.clients.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Нет привязок — найдите контрагента по ИНН или названию ниже.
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
        <input
          className="min-h-10 w-full rounded-xl border px-3 text-sm"
          placeholder="ИНН или название (от 2 символов)"
          value={clientQ}
          onChange={(e) => {
            setError(null);
            setClientQ(e.target.value);
          }}
        />
        {searching && (
          <p className="text-xs text-muted-foreground">Поиск…</p>
        )}
        {!searching && debouncedQ.trim().length >= 2 && hits.length === 0 && (
          <p className="text-xs text-muted-foreground">Ничего не найдено</p>
        )}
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
                  {h.client_type ? ` · ${h.client_type}` : ""}
                </span>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => addClient(h.id, user.clients.length === 0)}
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
