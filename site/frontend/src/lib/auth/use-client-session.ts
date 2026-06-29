"use client";

import { useEffect, useState } from "react";

import { subscribeAuthBroadcast } from "./auth-broadcast";
import { hasClientSession, SESSION_CHANGED_EVENT } from "./session";

/** Session hint safe for SSR: false until after mount, then reads `sva_session` cookie. */
export function useClientSession(): boolean {
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    const sync = () => setHasSession(hasClientSession());
    sync();
    const unsubBroadcast = subscribeAuthBroadcast(() => setHasSession(false));
    window.addEventListener(SESSION_CHANGED_EVENT, sync);
    window.addEventListener("focus", sync);
    return () => {
      unsubBroadcast();
      window.removeEventListener(SESSION_CHANGED_EVENT, sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  return hasSession;
}
