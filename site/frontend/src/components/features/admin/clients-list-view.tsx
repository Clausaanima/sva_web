"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import {
  AdminDataTable,
  AdminListToolbar,
  AdminTableEmptyRow,
} from "@/components/features/admin/primitives/admin-data-table";
import { AdminListError } from "@/components/features/admin/primitives/admin-list-error";
import { AdminListPagination } from "@/components/features/admin/primitives/admin-list-pagination";
import { AdminListSearchInput } from "@/components/features/admin/primitives/admin-list-search-input";
import { adminListClients, type AdminClientListItem } from "@/lib/api/admin-api";
import {
  ADMIN_LIST_PAGE_SIZE,
  adminListPageSlice,
} from "@/lib/admin/list-pagination";
import { CATALOG_SEARCH_DEBOUNCE_MS } from "@/lib/catalog/search-debounce";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";

const CLIENT_TYPE_LABELS: Record<string, string> = {
  ЮЛ: "Юрлицо",
  ИП: "ИП",
  ФЛ: "Физлицо",
  ГО: "Госорган",
};

function ClientLinkedUser({ c }: { c: AdminClientListItem }) {
  if (c.user_count === 0) {
    return <span className="text-amber-700">не привязан</span>;
  }
  if (c.user_count === 1 && c.linked_user_id) {
    return (
      <Link href={`/admin/users/${c.linked_user_id}`} className="underline">
        {c.linked_usernames ?? "открыть"}
      </Link>
    );
  }
  return (
    <span className="text-amber-700" title={c.linked_usernames ?? undefined}>
      несколько логинов ({c.user_count})
    </span>
  );
}

function ClientCard({ c }: { c: AdminClientListItem }) {
  return (
    <li className="border-t border-border px-3 py-3 text-sm first:border-t-0">
      <p className="break-words font-medium">{c.name}</p>
      <dl className="mt-1 space-y-0.5 text-xs text-muted-foreground">
        <div className="flex flex-wrap gap-x-2 gap-y-0.5">
          <dt className="shrink-0">ИНН:</dt>
          <dd className="break-all">{c.inn ?? "—"}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-0.5">
          <dt className="shrink-0">Тип:</dt>
          <dd>
            {c.client_type
              ? (CLIENT_TYPE_LABELS[c.client_type] ?? c.client_type)
              : "—"}
          </dd>
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-0.5">
          <dt className="shrink-0">Логин B2B:</dt>
          <dd className="min-w-0 break-words">
            <ClientLinkedUser c={c} />
          </dd>
        </div>
      </dl>
    </li>
  );
}

export function ClientsListView() {
  const searchParams = useSearchParams();
  const [clients, setClients] = useState<AdminClientListItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q, CATALOG_SEARCH_DEBOUNCE_MS);
  const [unlinkedOnly, setUnlinkedOnly] = useState(
    searchParams.get("unlinked") === "1",
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, unlinkedOnly]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const offset = (page - 1) * ADMIN_LIST_PAGE_SIZE;
    adminListClients({
      q: debouncedQ || undefined,
      unlinked_only: unlinkedOnly || undefined,
      limit: ADMIN_LIST_PAGE_SIZE + 1,
      offset,
    })
      .then((rows) => {
        if (cancelled) return;
        const slice = adminListPageSlice(rows, ADMIN_LIST_PAGE_SIZE);
        setClients(slice.items);
        setHasMore(slice.hasMore);
      })
      .catch(() => {
        if (!cancelled) setError("Не удалось загрузить контрагентов");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQ, unlinkedOnly, page]);

  const from = clients.length === 0 ? 0 : (page - 1) * ADMIN_LIST_PAGE_SIZE + 1;
  const to = (page - 1) * ADMIN_LIST_PAGE_SIZE + clients.length;

  return (
    <div className="space-y-4">
      <AdminListToolbar>
        <AdminListSearchInput
          value={q}
          onChange={setQ}
          placeholder="Поиск: название, ИНН"
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={unlinkedOnly}
            onChange={(e) => setUnlinkedOnly(e.target.checked)}
          />
          <span className="break-words">Только без пользователя</span>
        </label>
      </AdminListToolbar>
      {error ? <AdminListError message={error} /> : null}
      <p className="break-words text-xs text-muted-foreground">
        Данные из 1С —{" "}
        <Link href="/admin/sync-1c" className="underline">
          синхронизация
        </Link>
        . Один логин B2B — несколько юрлиц; одно юрлицо — один логин. Привязку
        делайте в карточке пользователя.
      </p>

      <div className="md:hidden overflow-hidden rounded-xl border border-border">
        {loading && clients.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">Загрузка…</p>
        ) : null}
        {!loading && clients.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">Нет записей по фильтру</p>
        ) : null}
        <ul>{clients.map((c) => <ClientCard key={c.id} c={c} />)}</ul>
        <AdminListPagination
          page={page}
          from={from}
          to={to}
          hasMore={hasMore}
          onPageChange={setPage}
        />
      </div>

      <div className="hidden md:block space-y-0">
        <AdminDataTable>
          <thead className="bg-muted/50">
            <tr>
              <th className="p-2">Название</th>
              <th className="p-2">ИНН</th>
              <th className="p-2">Тип</th>
              <th className="p-2">Логин B2B</th>
            </tr>
          </thead>
          <tbody>
            {loading && clients.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-4 text-muted-foreground">
                  Загрузка…
                </td>
              </tr>
            ) : null}
            {!loading && clients.length === 0 ? <AdminTableEmptyRow colSpan={4} /> : null}
            {clients.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="break-words p-2 font-medium">{c.name}</td>
                <td className="break-all p-2">{c.inn ?? "—"}</td>
                <td className="p-2">
                  {c.client_type
                    ? (CLIENT_TYPE_LABELS[c.client_type] ?? c.client_type)
                    : "—"}
                </td>
                <td className="break-words p-2">
                  <ClientLinkedUser c={c} />
                </td>
              </tr>
            ))}
          </tbody>
        </AdminDataTable>
        <AdminListPagination
          page={page}
          from={from}
          to={to}
          hasMore={hasMore}
          onPageChange={setPage}
          className="rounded-b-xl border border-t-0 border-border"
        />
      </div>

      <p className="break-words text-xs text-muted-foreground">
        Нужно выдать доступ?{" "}
        <Link href="/admin/users/new" className="underline">
          Создайте пользователя
        </Link>{" "}
        и привяжите один или несколько контрагентов.
      </p>
    </div>
  );
}
