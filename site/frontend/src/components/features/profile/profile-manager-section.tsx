"use client";

import { ManagerContactCard } from "@/components/features/checkout/manager-contact-card";
import { CompanyLocationCard } from "@/components/features/profile/company-location-card";
import { CompanySocialCard } from "@/components/features/profile/company-social-card";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { useMyManager } from "@/lib/profile/api";

function CompanyInfoBlocks() {
  return (
    <>
      <CompanySocialCard />
      <CompanyLocationCard />
    </>
  );
}

export function ProfileManagerSection() {
  const { data: manager, isLoading, isError } = useMyManager();

  if (isLoading) {
    return <LoadingState title="Менеджер" context="profile" compact />;
  }

  if (isError) {
    return (
      <div className="space-y-4">
        <section data-testid="profile-manager-error">
          <h2 className="mb-3 text-lg font-medium">Менеджер</h2>
          <ErrorState
            title="Контакты не загрузились"
            message="Повторите позже или посмотрите контакты на экране последнего заказа."
            onRetry={() => window.location.reload()}
            compact
          />
        </section>
        <CompanyInfoBlocks />
      </div>
    );
  }

  if (!manager) {
    return (
      <div className="space-y-4">
        <section data-testid="profile-manager-empty">
          <h2 className="mb-2 text-lg font-medium">Менеджер</h2>
          <p className="text-sm text-muted-foreground">
            Персональный менеджер пока не назначен. После первого заказа контакты
            также появятся на экране подтверждения.
          </p>
        </section>
        <CompanyInfoBlocks />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section data-testid="profile-manager">
        <h2 className="mb-3 text-lg font-medium">Ваш менеджер</h2>
        <ManagerContactCard contact={manager} />
        <p className="mt-3 text-xs text-muted-foreground">
          Для согласования заказа, изменения состава или сроков доставки свяжитесь
          с менеджером в Телеграм, Ватсап или по телефону.
        </p>
      </section>
      <CompanyInfoBlocks />
    </div>
  );
}
