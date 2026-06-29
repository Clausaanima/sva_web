import { describe, expect, it, beforeEach } from "vitest";

import {
  checkRateLimit,
  LOGIN_RATE_LIMIT,
  LOGIN_RATE_WINDOW_MS,
  resetRateLimitBuckets,
} from "./rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("allows requests under the limit", () => {
    for (let i = 0; i < LOGIN_RATE_LIMIT; i += 1) {
      expect(checkRateLimit("ip-1", LOGIN_RATE_LIMIT, LOGIN_RATE_WINDOW_MS, 1_000)).toEqual({
        allowed: true,
      });
    }
  });

  it("blocks when limit exceeded in the same window", () => {
    const now = 5_000;
    for (let i = 0; i < LOGIN_RATE_LIMIT; i += 1) {
      checkRateLimit("ip-2", LOGIN_RATE_LIMIT, LOGIN_RATE_WINDOW_MS, now);
    }
    const blocked = checkRateLimit("ip-2", LOGIN_RATE_LIMIT, LOGIN_RATE_WINDOW_MS, now + 1);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it("resets after the window elapses", () => {
    const start = 10_000;
    for (let i = 0; i < LOGIN_RATE_LIMIT; i += 1) {
      checkRateLimit("ip-3", LOGIN_RATE_LIMIT, LOGIN_RATE_WINDOW_MS, start);
    }
    const afterWindow = checkRateLimit(
      "ip-3",
      LOGIN_RATE_LIMIT,
      LOGIN_RATE_WINDOW_MS,
      start + LOGIN_RATE_WINDOW_MS,
    );
    expect(afterWindow).toEqual({ allowed: true });
  });
});
