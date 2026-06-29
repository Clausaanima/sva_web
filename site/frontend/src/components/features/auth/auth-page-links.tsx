import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AuthPageLinksProps = {
  className?: string;
};

export function AuthPageLinks({ className }: AuthPageLinksProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 border-t border-border pt-4 text-sm",
        className,
      )}
    >
      <Link
        href="/welcome"
        className={cn(buttonVariants({ variant: "outline" }), "w-full")}
        data-testid="auth-first-login"
      >
        Первый вход
      </Link>
      <Link
        href="/forgot-password"
        className="text-muted-foreground underline hover:text-foreground"
        data-testid="auth-forgot-password"
      >
        Забыли пароль?
      </Link>
      <Link
        href="/register"
        className={cn(buttonVariants({ variant: "outline" }), "w-full")}
        data-testid="auth-register"
      >
        Заявка на регистрацию
      </Link>
    </div>
  );
}
