import type { ManagerContact } from "@/lib/orders/api";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ManagerContactCardProps = {
  contact: ManagerContact;
};

export function ManagerContactCard({ contact }: ManagerContactCardProps) {
  return (
    <div
      className="rounded-[var(--radius-lg)] border border-[var(--accent-green)]/40 bg-surface p-4"
      data-testid="checkout-manager-contact"
    >
      <h2
        className="mb-2 text-lg font-normal"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        Связь с менеджером
      </h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Заказ отправлен менеджеру. Для согласования используйте удобный канал:
      </p>
      {contact.manager_name ? (
        <p className="mb-3 text-sm font-medium">{contact.manager_name}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {contact.telegram_url ? (
          <a
            href={contact.telegram_url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline" }), "text-sm")}
          >
            Телеграм
          </a>
        ) : null}
        {contact.whatsapp_url ? (
          <a
            href={contact.whatsapp_url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline" }), "text-sm")}
          >
            Ватсап
          </a>
        ) : null}
        {contact.phone ? (
          <a
            href={`tel:${contact.phone.replace(/\s/g, "")}`}
            className={cn(buttonVariants({ variant: "outline" }), "text-sm")}
          >
            {contact.phone}
          </a>
        ) : null}
      </div>
    </div>
  );
}
