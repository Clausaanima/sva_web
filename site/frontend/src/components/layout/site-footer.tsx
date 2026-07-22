import Link from "next/link";

import { SvaFloraLogo } from "@/components/brand/sva-flora-logo";
import { SVA_CONTACT } from "@/lib/home/constants";
import { LEGAL_DOCUMENTS, type LegalDocumentId } from "@/lib/legal/paths";

const SECTION_LINKS = [
  { href: "/", label: "Главная" },
  { href: "/catalog", label: "Каталог" },
  { href: "/seasonality", label: "Сезонность" },
  { href: "/faq", label: "Помощь" },
] as const;

const CABINET_LINKS = [
  { href: "/register", label: "Заявка на доступ" },
  { href: "/login?from=/", label: "Войти в ЛК" },
  { href: "/transit", label: "Цветы в пути" },
  { href: "/cart", label: "Корзина" },
] as const;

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
    <footer className="site-footer home-body" data-testid="site-footer">
      <div className="site-footer__inner site-footer__inner--land">
        <div className="site-footer__grid site-footer__grid--land">
          <div className="site-footer__brand">
            <Link href="/" aria-label="SVA Flora — главная" className="site-footer__logo">
              <SvaFloraLogo width={44} height={44} className="h-10 w-10" />
            </Link>
            <p className="site-footer__tagline">
              B2B-платформа для оптовых клиентов
            </p>
          </div>

          <div className="site-footer__col">
            <p className="site-footer__heading">Разделы</p>
            <nav className="site-footer__nav" aria-label="Разделы сайта" data-testid="footer-nav-main">
              {SECTION_LINKS.map(({ href, label }) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="site-footer__col">
            <p className="site-footer__heading">Кабинет</p>
            <nav className="site-footer__nav" aria-label="Кабинет">
              {CABINET_LINKS.map(({ href, label }) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="site-footer__col">
            <p className="site-footer__heading">Контакты</p>
            <div className="site-footer__contacts">
              <a href={SVA_CONTACT.phoneHref}>{SVA_CONTACT.phone}</a>
              <a href={SVA_CONTACT.emailHref}>{SVA_CONTACT.email}</a>
            </div>
          </div>
        </div>

        <div className="site-footer__bottom">
          <nav
            className="site-footer__nav site-footer__nav--legal"
            aria-label="Юридическая информация"
            data-testid="legal-footer-links"
          >
            {LEGAL_LINK_ORDER.map((id) => (
              <Link
                key={id}
                href={LEGAL_DOCUMENTS[id].path}
                data-testid={`footer-legal-${id}`}
              >
                {LEGAL_DOCUMENTS[id].navLabel}
              </Link>
            ))}
          </nav>
          <p className="site-footer__copy">© {year} SVA Flora Group</p>
        </div>
      </div>
    </footer>
  );
}
