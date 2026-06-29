import { Suspense } from "react";

import { ContentProductsListView } from "@/components/features/admin/content-products-list-view";

export default function AdminContentProductsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Загрузка…</p>}>
      <ContentProductsListView />
    </Suspense>
  );
}
