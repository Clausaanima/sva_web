import Link from "next/link";
import { Mail, Phone } from "lucide-react";

import { SVA_CONTACT } from "@/lib/home/constants";
import { LEGAL_DOCUMENTS, type LegalDocumentId } from "@/lib/legal/paths";

const LEGAL_LINK_ORDER: LegalDocumentId[] = [
  "privacy",
  "cookie",
  "terms",
  "offer",
  "rekvizity",
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="home-body mt-auto border-t border-border px-3 py-6 text-xs text-muted-foreground md:px-4 sm:text-sm"
      data-testid="site-footer"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <nav
          className="flex flex-wrap gap-x-4 gap-y-1"
          aria-label="Разделы сайта"
          data-testid="footer-nav-main"
        >
          <Link href="/catalog" className="hover:text-foreground">
            Каталог
          </Link>
          <Link href="/seasonality" className="hover:text-foreground">
            Сезонность
          </Link>
          <Link href="/faq" className="hover:text-foreground">
            Помощь
          </Link>
          <Link href="/anketa" className="hover:text-foreground">
            Опрос
          </Link>
          <Link href="/register" className="hover:text-foreground">
            Заявка на доступ
          </Link>
        </nav>

        <nav
          className="flex flex-wrap gap-x-4 gap-y-1"
          aria-label="Юридическая информация"
          data-testid="legal-footer-links"
        >
          {LEGAL_LINK_ORDER.map((id) => (
            <Link
              key={id}
              href={LEGAL_DOCUMENTS[id].path}
              className="hover:text-foreground"
              data-testid={`footer-legal-${id}`}
            >
              {LEGAL_DOCUMENTS[id].navLabel}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <a
            href={SVA_CONTACT.phoneHref}
            className="inline-flex items-center gap-1.5 hover:text-foreground"
          >
            <Phone className="size-3.5" strokeWidth={1.5} aria-hidden />
            {SVA_CONTACT.phone}
          </a>
          <a
            href={SVA_CONTACT.emailHref}
            className="inline-flex items-center gap-1.5 hover:text-foreground"
          >
            <Mail className="size-3.5" strokeWidth={1.5} aria-hidden />
            {SVA_CONTACT.email}
          </a>
          <Link href="/rekvizity" className="hover:text-foreground" data-testid="footer-rekvizity">
            Реквизиты
          </Link>
        </div>

        <p className="text-[11px] text-muted-foreground">
          © {year} SVA Flora Group · B2B-платформа для оптовых клиентов
        </p>
      </div>
    </footer>
  );
}
