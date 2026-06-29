"use client";

import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { LoadingState } from "@/components/feedback/loading-state";
import { FaqView } from "@/components/features/faq/faq-view";
import { OrdersListView } from "@/components/features/orders/orders-list-view";
import { ProfileAccountSection } from "@/components/features/profile/profile-account-section";
import { ProfileClientsSection } from "@/components/features/profile/profile-clients-section";
import { ProfileManagerSection } from "@/components/features/profile/profile-manager-section";
import {
  ProfileTabs,
  activeProfileTab,
} from "@/components/features/profile/profile-tabs";
import { ProfileSecuritySection } from "@/components/features/profile/profile-security-section";
import { ProfileStatsDashboard } from "@/components/features/profile/profile-stats-dashboard";
import { QualitySurveyView } from "@/components/features/survey/quality-survey-view";
import { StaffShopNotice } from "@/components/features/auth/staff-shop-notice";
import { useClients, useMe } from "@/lib/orders/api";
import type { ClientWithMeta } from "@/lib/profile/api";
import type { UserProfileExtended } from "@/lib/profile/api";

function ProfileContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = activeProfileTab(pathname, searchParams);

  const { data: profile, isLoading: profileLoading } = useMe();
  const { data: clients, isLoading: clientsLoading } = useClients();

  if (!profileLoading && profile?.is_staff) {
    return (
      <div className="px-3 py-4 md:px-4">
        <StaffShopNotice username={profile.username} />
      </div>
    );
  }

  return (
    <div className="px-3 py-4 md:px-4">
      <h1
        className="mb-3 text-2xl font-normal sm:text-3xl"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        Кабинет
      </h1>
      <ProfileTabs />

      {tab === "stats" ? <ProfileStatsDashboard /> : null}

      {tab === "account" ? (
        <ProfileAccountSection
          profile={profile as UserProfileExtended | undefined}
          isLoading={profileLoading}
        />
      ) : null}

      {tab === "clients" ? (
        <ProfileClientsSection
          clients={clients as ClientWithMeta[] | undefined}
          isLoading={clientsLoading}
        />
      ) : null}

      {tab === "orders" ? <OrdersListView embedded /> : null}

      {tab === "faq" ? <FaqView embedded /> : null}

      {tab === "manager" ? <ProfileManagerSection /> : null}

      {tab === "survey" ? <QualitySurveyView embedded /> : null}

      {tab === "security" ? <ProfileSecuritySection /> : null}
    </div>
  );
}

export function ProfileView() {
  return (
    <Suspense
      fallback={
        <LoadingState
          title="Открываем кабинет"
          context="profile"
          className="max-w-none border-0 bg-transparent py-10"
        />
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
