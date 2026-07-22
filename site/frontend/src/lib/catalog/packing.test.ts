import { describe, expect, it } from "vitest";

import {
  clampCartLineQuantity,
  clampOrderQuantity,
  isAtMaxPackQuantity,
  maxPackOrderQuantity,
  maxPreorderHintLabel,
} from "./packing";

describe("clampOrderQuantity", () => {
  it("limits in-stock quantity to stock aligned to pack", () => {
    expect(
      clampOrderQuantity(100, { packQuantity: 25, stockQuantity: 60 }),
    ).toBe(50);
  });

  it("returns 0 when stock is below one pack", () => {
    expect(
      clampOrderQuantity(25, { packQuantity: 25, stockQuantity: 10 }),
    ).toBe(0);
  });

  it("does not cap preorder without max limit", () => {
    expect(
      clampOrderQuantity(500, { packQuantity: 25, isPreorder: true }),
    ).toBe(500);
  });

  it("caps preorder by max_preorder_quantity", () => {
    expect(
      clampOrderQuantity(100, {
        packQuantity: 25,
        isPreorder: true,
        maxPreorderQuantity: 40,
      }),
    ).toBe(25);
  });
});

describe("maxPreorderHintLabel", () => {
  it("formats Russian max stems label", () => {
    expect(maxPreorderHintLabel(1200)).toMatch(/Макс\.\s*1[\s\u00a0]?200 стеблей/);
  });
});

describe("clampCartLineQuantity", () => {
  it("reuses pack and stock from cart line", () => {
    expect(
      clampCartLineQuantity(
        {
          packQuantity: 25,
          stockQuantity: 75,
          isPreorder: false,
        },
        200,
      ),
    ).toBe(75);
  });

  it("caps preorder line by maxPreorderQuantity", () => {
    expect(
      clampCartLineQuantity(
        {
          packQuantity: 25,
          stockQuantity: 200,
          isPreorder: true,
          maxPreorderQuantity: 40,
        },
        100,
      ),
    ).toBe(25);
  });
});

describe("isAtMaxPackQuantity", () => {
  it("is true at stock ceiling", () => {
    const stock = 50;
    const pack = 25;
    const qty = maxPackOrderQuantity(stock, pack);
    expect(isAtMaxPackQuantity(qty, pack, stock)).toBe(true);
  });

  it("is false when another pack fits", () => {
    expect(isAtMaxPackQuantity(25, 25, 75)).toBe(false);
  });
});
