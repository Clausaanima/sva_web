"use client";

import { useLayoutEffect, useState } from "react";

import { subscribeAuthBroadcast } from "./auth-broadcast";
import { hasClientSession, SESSION_CHANGED_EVENT } from "./session";

export type ClientSessionState = {
  loggedIn: boolean;
  ready: boolean;
};

/** Session hint safe for SSR: `ready` until cookie is read on the client. */
export function useClientSession(): ClientSessionState {
  const [state, setState] = useState<ClientSessionState>({
    loggedIn: false,
    ready: false,
  });

  useLayoutEffect(() => {
    const sync = () =>
      setState({ loggedIn: hasClientSession(), ready: true });
    sync();
    const unsubBroadcast = subscribeAuthBroadcast(() =>
      setState({ loggedIn: false, ready: true }),
    );
    const onSessionChanged = () => sync();
    window.addEventListener(SESSION_CHANGED_EVENT, onSessionChanged);
    window.addEventListener("focus", onSessionChanged);
    return () => {
      unsubBroadcast();
      window.removeEventListener(SESSION_CHANGED_EVENT, onSessionChanged);
      window.removeEventListener("focus", onSessionChanged);
    };
  }, []);

  return state;
}
