import { describe, expect, it } from "vitest";

import { recoveryErrorMessage, RECOVERY_COPY } from "./query-recovery";

describe("query-recovery", () => {
  it("includes screen-specific hint for catalog", () => {
    const msg = recoveryErrorMessage(new Error("network"), "catalog");
    expect(msg).toContain(RECOVERY_COPY.catalog.hint.slice(0, 20));
  });

  it("orders copy mentions saved orders", () => {
    expect(RECOVERY_COPY.orders.hint).toMatch(/сохранен/i);
  });
});
