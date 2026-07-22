import { CookieSettingsPanel } from "@/components/legal/cookie-settings-panel";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { loadLegalDocument } from "@/lib/legal/load-document";

export const metadata = {
  title: "Cookie — SVA Flora",
};

export default function CookiePolicyPage() {
  const document = loadLegalDocument("cookie");
  return (
    <LegalDocumentView document={document} afterContent={<CookieSettingsPanel />} />
  );
}
