const CHANNEL_NAME = "sva-auth";

export function broadcastLogout(): void {
  if (typeof BroadcastChannel === "undefined") {
    return;
  }
  new BroadcastChannel(CHANNEL_NAME).postMessage({ type: "logout" });
}

export function subscribeAuthBroadcast(onLogout: () => void): () => void {
  if (typeof BroadcastChannel === "undefined") {
    return () => {};
  }
  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
    if (event.data?.type === "logout") {
      onLogout();
    }
  };
  return () => channel.close();
}
