import { describe, expect, it } from "vitest";
import { formatRubAmount, toRubNumber } from "./format";

describe("formatRubAmount", () => {
  it("formats finite numbers", () => {
    expect(formatRubAmount(1650)).toBe("1\u00a0650 ₽");
  });

  it("formats Decimal JSON strings from API", () => {
    expect(toRubNumber("1650.00")).toBe(1650);
    expect(formatRubAmount("1650.00")).toBe("1\u00a0650 ₽");
    expect(formatRubAmount("98.50")).toBe("99 ₽");
  });

  it("falls back to 0 for invalid values", () => {
    expect(formatRubAmount(undefined)).toBe("0 ₽");
    expect(formatRubAmount("not-a-number")).toBe("0 ₽");
  });
});
