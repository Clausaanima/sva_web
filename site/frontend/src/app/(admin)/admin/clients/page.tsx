import { Suspense } from "react";

import { ClientsListView } from "@/components/features/admin/clients-list-view";

export default function AdminClientsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Контрагенты из 1С</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Загрузка…</p>}>
        <ClientsListView />
      </Suspense>
    </div>
  );
}
