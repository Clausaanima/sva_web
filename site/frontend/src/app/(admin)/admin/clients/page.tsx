import { Suspense } from "react";

import { ClientsListView } from "@/components/features/admin/clients-list-view";

export default function AdminClientsPage() {
  return (
    <div className="space-y-4">
      <h1 className="break-words text-xl font-semibold sm:text-2xl">Контрагенты из 1С</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Загрузка…</p>}>
        <ClientsListView />
      </Suspense>
    </div>
  );
}
