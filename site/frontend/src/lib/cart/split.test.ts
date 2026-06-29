import { describe, expect, it } from "vitest";

import {
  cartHref,
  linesForCheckoutScope,
  splitCartLines,
} from "./split";
import type { CartLine } from "@/stores/cart";

function line(isPreorder: boolean): CartLine {
  return {
    linkId: isPreorder ? "t1" : "s1",
    productId: isPreorder ? "prod-t1" : "prod-s1",
    productName: "Test",
    imageUrl: "/catalog/prod-s1/000.jpg",
    quantity: 1,
    packQuantity: 10,
    priceRub: 100,
    isPreorder,
  };
}

describe("cart split", () => {
  it("splits stock and transit lines", () => {
    const { stockLines, transitLines } = splitCartLines([
      line(false),
      line(true),
    ]);
    expect(stockLines).toHaveLength(1);
    expect(transitLines).toHaveLength(1);
  });

  it("checkout scope filters lines", () => {
    const lines = [line(false), line(true)];
    expect(linesForCheckoutScope(lines, "transit")).toHaveLength(1);
    expect(cartHref("transit")).toBe("/cart/transit");
  });
});
