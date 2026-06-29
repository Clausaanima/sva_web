import { describe, expect, it } from "vitest";

import {
  cartLineDetailHref,
  productIdFromImageUrl,
  resolveCartLineProductId,
} from "./line-detail";
import type { CartLine } from "@/stores/cart";

const PID = "2dae9083-681e-3859-1cb6-c523289e277c";

describe("cart line-detail", () => {
  it("extracts product id from image path", () => {
    expect(productIdFromImageUrl(`/catalog/${PID}/000.jpg`)).toBe(PID);
  });

  it("builds PDP href from image when productId missing", () => {
    const line: CartLine = {
      linkId: "link-1",
      productName: "Rose",
      imageUrl: `/catalog/${PID}/001.jpg`,
      quantity: 25,
      packQuantity: 25,
      priceRub: 100,
    };
    expect(cartLineDetailHref(line)).toBe(`/catalog/${PID}?scope=in_stock`);
    expect(resolveCartLineProductId(line)).toBe(PID);
  });
});
