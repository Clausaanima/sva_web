import { clearAuthTokens } from "./token";

export async function logoutSession(): Promise<void> {
  await clearAuthTokens();
}
