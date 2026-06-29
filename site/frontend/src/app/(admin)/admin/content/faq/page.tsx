import { Suspense } from "react";

import { FaqEditorView } from "@/components/features/admin/faq-editor-view";

export default function AdminContentFaqPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Загрузка…</p>}>
      <FaqEditorView />
    </Suspense>
  );
}
