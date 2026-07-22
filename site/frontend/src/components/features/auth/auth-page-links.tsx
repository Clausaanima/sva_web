import Link from "next/link";

import { cn } from "@/lib/utils";

type AuthPageLinksProps = {
  className?: string;
};

export function AuthPageLinks({ className }: AuthPageLinksProps) {
  return (
    <nav
      className={cn("auth-page-links", className)}
      aria-label="Дополнительные действия"
    >
      <Link href="/welcome" data-testid="auth-first-login">
        Первый вход по ссылке
      </Link>
      <Link href="/forgot-password" data-testid="auth-forgot-password">
        Забыли пароль?
      </Link>
      <Link href="/register" data-testid="auth-register">
        Заявка на регистрацию
      </Link>
    </nav>
  );
}
