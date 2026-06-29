/** Fixed-window in-memory rate limiter for BFF Route Handlers. */

type Window = { count: number; startedAt: number };

const buckets = new Map<string, Window>();

export const LOGIN_RATE_LIMIT = 10;
export const LOGIN_RATE_WINDOW_MS = 60_000;

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSec: number };

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  const entry = buckets.get(key);
  if (!entry || now - entry.startedAt >= windowMs) {
    buckets.set(key, { count: 1, startedAt: now });
    return { allowed: true };
  }
  if (entry.count >= limit) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((windowMs - (now - entry.startedAt)) / 1000),
    );
    return { allowed: false, retryAfterSec };
  }
  entry.count += 1;
  return { allowed: true };
}

/** Test helper — reset in-memory state between Vitest cases. */
export function resetRateLimitBuckets(): void {
  buckets.clear();
}
