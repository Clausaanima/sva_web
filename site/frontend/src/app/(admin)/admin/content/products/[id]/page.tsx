import { Suspense } from "react";

import { ProductEditorView } from "@/components/features/admin/product-editor-view";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminContentProductPage({ params }: PageProps) {
  const { id } = await params;
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Загрузка…</p>}>
      <ProductEditorView productId={id} embedded />
    </Suspense>
  );
}
