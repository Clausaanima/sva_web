import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { loadLegalDocument } from "@/lib/legal/load-document";

export const metadata = {
  title: "Реквизиты — SVA Flora",
};

export default function RekvizityPage() {
  const document = loadLegalDocument("rekvizity");
  return <LegalDocumentView document={document} />;
}
