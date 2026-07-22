"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  AdminDataTable,
  AdminListToolbar,
  AdminTableEmptyRow,
} from "@/components/features/admin/primitives/admin-data-table";
import { AdminListError } from "@/components/features/admin/primitives/admin-list-error";
import { AdminListPagination } from "@/components/features/admin/primitives/admin-list-pagination";
import { AdminListSearchInput } from "@/components/features/admin/primitives/admin-list-search-input";
import { adminListUsers, type AdminUserListItem } from "@/lib/api/admin-api";
import {
  ADMIN_LIST_PAGE_SIZE,
  adminListPageSlice,
} from "@/lib/admin/list-pagination";
import { CATALOG_SEARCH_DEBOUNCE_MS } from "@/lib/catalog/search-debounce";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { cn } from "@/lib/utils";

type UsersListViewProps = {
  variant?: "page" | "split";
};

function userStatusLabel(u: AdminUserListItem): string {
  if (!u.is_approved) return "Не одобрен";
  if (!u.password_set_at) return "Ждёт активации";
  return "Активен";
}

function clientsLabel(u: AdminUserListItem): string {
  if (u.client_count === 0) return "нет контрагентов";
  if (u.client_count === 1) {
    return u.clients_summary ?? u.default_client_name ?? "1 контрагент";
  }
  return `${u.client_count} шт. · ${u.clients_summary ?? u.default_client_name ?? ""}`;
}

export function UsersListView({ variant = "page" }: UsersListViewProps) {
  const pathname = usePathname();
  const isSplit = variant === "split";
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q, CATALOG_SEARCH_DEBOUNCE_MS);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, pendingOnly]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const offset = (page - 1) * ADMIN_LIST_PAGE_SIZE;
    adminListUsers({
      q: debouncedQ || undefined,
      pending_activation: pendingOnly || undefined,
      limit: ADMIN_LIST_PAGE_SIZE + 1,
      offset,
    })
      .then((rows) => {
        if (cancelled) return;
        const slice = adminListPageSlice(rows, ADMIN_LIST_PAGE_SIZE);
        setUsers(slice.items);
        setHasMore(slice.hasMore);
      })
      .catch(() => {
        if (!cancelled) setError("Не удалось загрузить список");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQ, pendingOnly, page]);

  const from = users.length === 0 ? 0 : (page - 1) * ADMIN_LIST_PAGE_SIZE + 1;
  const to = (page - 1) * ADMIN_LIST_PAGE_SIZE + users.length;

  const listBody = isSplit ? (
    <>
      {loading && users.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">Загрузка…</p>
      ) : null}
      {!loading && users.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">Нет записей по фильтру</p>
      ) : null}
      <ul className="divide-y">
        {users.map((u) => {
          const href = `/admin/users/${u.id}`;
          const selected = pathname === href;
          return (
            <li key={u.id}>
              <Link
                href={href}
                className={cn(
                  "block px-4 py-3 text-sm transition-colors hover:bg-muted/40",
                  selected && "bg-primary/10",
                )}
                aria-current={selected ? "page" : undefined}
              >
                <p className="break-words font-medium">{u.username}</p>
                <p className="break-words text-xs text-muted-foreground">
                  {u.full_name ?? "—"} · {clientsLabel(u)}
                </p>
                <p className="text-xs text-muted-foreground">{userStatusLabel(u)}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  ) : (
    <>
      <thead className="bg-muted/50">
        <tr>
          <th className="p-2">Логин</th>
          <th className="p-2">Имя</th>
          <th className="p-2">Контрагенты</th>
          <th className="p-2">Статус</th>
        </tr>
      </thead>
      <tbody>
        {loading && users.length === 0 ? (
          <tr>
            <td colSpan={4} className="p-4 text-muted-foreground">
              Загрузка…
            </td>
          </tr>
        ) : null}
        {!loading && users.length === 0 ? <AdminTableEmptyRow colSpan={4} /> : null}
        {users.map((u) => (
          <tr key={u.id} className="border-t">
            <td className="break-words p-2">
              <Link href={`/admin/users/${u.id}`} className="underline">
                {u.username}
              </Link>
            </td>
            <td className="break-words p-2">{u.full_name ?? "—"}</td>
            <td className="break-words p-2" title={u.clients_summary ?? undefined}>
              {u.client_count === 0 && (
                <span className="text-amber-700">нет</span>
              )}
              {u.client_count === 1 &&
                (u.clients_summary ?? u.default_client_name ?? "—")}
              {u.client_count > 1 && (
                <span>
                  {u.client_count} шт. ·{" "}
                  {u.clients_summary ?? u.default_client_name}
                </span>
              )}
            </td>
            <td className="p-2">{userStatusLabel(u)}</td>
          </tr>
        ))}
      </tbody>
    </>
  );

  const pagination = (
    <AdminListPagination
      page={page}
      from={from}
      to={to}
      hasMore={hasMore}
      onPageChange={setPage}
      compact={isSplit}
      className="shrink-0"
    />
  );

  return (
    <div className={cn("space-y-4", isSplit && "flex h-full min-h-0 flex-col")}>
      {isSplit && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">Пользователи</h2>
          <Link
            href="/admin/users/new"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <Plus className="mr-1 size-4" aria-hidden />
            Создать
          </Link>
        </div>
      )}
      <div className={cn("shrink-0 space-y-3", isSplit ? "px-4" : undefined)}>
        <AdminListToolbar>
          <AdminListSearchInput
            value={q}
            onChange={setQ}
            placeholder="Поиск: логин, имя, email"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={pendingOnly}
              onChange={(e) => setPendingOnly(e.target.checked)}
            />
            <span className="break-words">Ждут активации</span>
          </label>
        </AdminListToolbar>
        {error ? <AdminListError message={error} /> : null}
      </div>
      <div
        className={cn(
          isSplit ? "min-h-0 flex-1 overflow-y-auto" : undefined,
        )}
      >
        {isSplit ? listBody : <AdminDataTable>{listBody}</AdminDataTable>}
      </div>
      {pagination}
      {!isSplit && (
        <div className="flex items-center justify-between">
          <span />
          <Link
            href="/admin/users/new"
            className="inline-flex min-h-7 items-center rounded-xl border px-3 text-sm font-medium hover:bg-muted/30"
          >
            + Создать пользователя
          </Link>
        </div>
      )}
    </div>
  );
}
