import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { loadLegalDocument } from "@/lib/legal/load-document";

export const metadata = {
  title: "Пользовательское соглашение — SVA Flora",
};

export default function TermsPage() {
  const document = loadLegalDocument("terms");
  return <LegalDocumentView document={document} />;
}
