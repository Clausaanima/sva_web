import type { ManagerContact } from "@/lib/orders/api";
import { cn } from "@/lib/utils";

type ManagerContactCardProps = {
  contact: ManagerContact;
  className?: string;
};

function IconTelegram({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M21 4 10.5 14.5" />
      <path d="M21 4 14.5 21l-4-6.5L4 11.5 21 4Z" />
    </svg>
  );
}

function IconWhatsApp({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path d="M12 3a8.5 8.5 0 0 0-7.4 12.8L3 21l5.4-1.4A8.5 8.5 0 1 0 12 3Z" />
      <path d="M9.5 10.5c.3.8 1.2 2.1 2.4 2.7 1 .5 1.6.6 1.9.5l1.2-1.1c.1-.1.3-.1.4 0l1.6 1.1c.1.1.1.3 0 .4-.3.5-1 1.2-1.7 1.5-.8.4-1.7.5-2.9-.1-1.3-.6-2.6-1.8-3.4-3.2-.7-1.2-.9-2.2-.6-3 .2-.5.8-1.1 1.1-1.4.1-.1.3-.1.4 0l.9.7c.1.1.3.1.4 0l.7-.8c.1-.1.1-.3 0-.4l-.7-.9c-.1-.1-.1-.3 0-.4.3-.3.9-.9 1.1-1 .1-.1.3-.1.4 0Z" />
    </svg>
  );
}

function IconPhone({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path d="M6.5 4.8c0-.7.5-1.2 1.1-1.3l2.2-.4c.5-.1 1 .2 1.1.7l.8 3.1c.1.4-.1.9-.5 1.1l-1.4.9a11.5 11.5 0 0 0 5.8 5.8l.9-1.4c.2-.4.7-.6 1.1-.5l3.1.8c.5.1.8.6.7 1.1l-.4 2.2c-.1.6-.6 1.1-1.3 1.1-2.8 0-9.2-6.4-9.2-9.2Z" />
    </svg>
  );
}

const channelLinkClass =
  "inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground";

export function ManagerContactCard({ contact, className }: ManagerContactCardProps) {
  const channels = [
    contact.telegram_url
      ? {
          key: "telegram",
          href: contact.telegram_url,
          label: "Телеграм",
          icon: IconTelegram,
          external: true,
        }
      : null,
    contact.whatsapp_url
      ? {
          key: "whatsapp",
          href: contact.whatsapp_url,
          label: "Ватсап",
          icon: IconWhatsApp,
          external: true,
        }
      : null,
    contact.phone
      ? {
          key: "phone",
          href: `tel:${contact.phone.replace(/\s/g, "")}`,
          label: contact.phone,
          icon: IconPhone,
          external: false,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item != null);

  return (
    <div
      className={cn("rounded-[var(--radius-lg)] bg-surface/40 p-4", className)}
      data-testid="checkout-manager-contact"
    >
      {contact.manager_name ? (
        <p className="mb-2 text-sm font-medium text-foreground">{contact.manager_name}</p>
      ) : null}
      {channels.length > 0 ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {channels.map((channel) => {
            const Icon = channel.icon;
            return (
              <li key={channel.key}>
                <a
                  href={channel.href}
                  {...(channel.external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className={channelLinkClass}
                  data-testid={`manager-contact-${channel.key}`}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{channel.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
