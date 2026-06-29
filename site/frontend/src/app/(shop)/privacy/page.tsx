import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { loadLegalDocument } from "@/lib/legal/load-document";

export const metadata = {
  title: "Персональные данные — SVA Flora",
};

export default function PrivacyPage() {
  const document = loadLegalDocument("privacy");
  return <LegalDocumentView document={document} />;
}
