import Link from "next/link";

import { UsersListView } from "@/components/features/admin/users-list-view";

export default function AdminUsersPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Пользователи B2B</h1>
        <Link href="/admin/users/new" className="text-sm underline">
          + Создать
        </Link>
      </div>
      <UsersListView />
    </div>
  );
}
