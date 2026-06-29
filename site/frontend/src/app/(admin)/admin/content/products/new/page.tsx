import { Suspense } from "react";

import { ProductNewWizard } from "@/components/features/admin/product-new-wizard";

export default function AdminContentProductNewPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Загрузка…</p>}>
      <ProductNewWizard />
    </Suspense>
  );
}
