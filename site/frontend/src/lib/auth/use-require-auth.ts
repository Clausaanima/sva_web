"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import {
  authRequiredUrl,
  type AuthGateReason,
} from "@/lib/auth/access";
import { useClientSession } from "@/lib/auth/use-client-session";

/** Редирект гостя на экран «нужен вход»; для авторизованных — true. */
export function useRequireAuth(defaultReason: AuthGateReason = "default") {
  const router = useRouter();
  const { loggedIn, ready: sessionReady } = useClientSession();

  const requireAuth = useCallback(
    (fromPath: string, reason: AuthGateReason = defaultReason): boolean => {
      if (!sessionReady) {
        return false;
      }
      if (loggedIn) {
        return true;
      }
      router.push(authRequiredUrl(fromPath, reason));
      return false;
    },
    [loggedIn, router, defaultReason, sessionReady],
  );

  return { loggedIn, sessionReady, requireAuth };
}
