import Link from "next/link";
import type { ReactNode } from "react";

import type { LegalDocument } from "@/lib/legal/load-document";
import { LEGAL_DOCUMENTS, type LegalDocumentId } from "@/lib/legal/paths";
import { cn } from "@/lib/utils";

type LegalDocumentViewProps = {
  document: LegalDocument;
  afterContent?: ReactNode;
};

export function LegalDocumentView({ document, afterContent }: LegalDocumentViewProps) {
  const isDraft = document.status === "draft";

  return (
    <article
      className="mx-auto max-w-3xl px-3 py-6 md:px-4 md:py-8"
      data-testid={`legal-${document.id}`}
    >
      <nav className="mb-4 text-xs text-muted-foreground" aria-label="Юридические документы">
        <Link href="/" className="hover:text-foreground">
          Главная
        </Link>
        <span className="mx-2">/</span>
        <span>{document.title}</span>
      </nav>

      <header className="mb-6 border-b border-border pb-4">
        <h1
          className="text-2xl font-normal sm:text-3xl"
          style={{ fontFamily: "var(--font-accent)" }}
        >
          {document.title}
        </h1>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {document.version ? <span>Версия: {document.version}</span> : null}
          {isDraft ? (
            <span className="rounded-full border border-amber-500/50 bg-amber-500/10 px-2 py-0.5 text-amber-900">
              Черновик — требуется утверждение юриста
            </span>
          ) : null}
        </div>
      </header>

      <div
        className={cn(
          "legal-prose home-body space-y-3 text-sm leading-relaxed text-muted-foreground",
          "[&_a]:text-foreground [&_strong]:text-foreground",
        )}
        dangerouslySetInnerHTML={{ __html: document.html }}
      />

      {afterContent}

      <footer className="mt-8 border-t border-border pt-4">
        <p className="mb-2 text-xs font-medium text-foreground">См. также</p>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {(Object.keys(LEGAL_DOCUMENTS) as LegalDocumentId[])
            .filter((id) => id !== document.id)
            .map((id) => (
              <li key={id}>
                <Link
                  href={LEGAL_DOCUMENTS[id].path}
                  className="underline hover:text-foreground"
                >
                  {LEGAL_DOCUMENTS[id].navLabel}
                </Link>
              </li>
            ))}
        </ul>
      </footer>
    </article>
  );
}
