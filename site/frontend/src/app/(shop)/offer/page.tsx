import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { loadLegalDocument } from "@/lib/legal/load-document";

export const metadata = {
  title: "Условия B2B — SVA Flora",
};

export default function OfferPage() {
  const document = loadLegalDocument("offer");
  return <LegalDocumentView document={document} />;
}
