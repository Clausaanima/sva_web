import { describe, expect, it } from "vitest";

import {
  applyResolvedCartLine,
  resolvedCartLineChanged,
} from "./apply-resolved-cart-line";

const baseLine = {
  linkId: "link-1",
  productName: "Rose",
  quantity: 25,
  packQuantity: 25,
  priceRub: 100,
  isPreorder: false,
};

describe("applyResolvedCartLine", () => {
  it("updates price and pack from server row", () => {
    const merged = applyResolvedCartLine(baseLine, {
      link_id: "link-1",
      product_id: "prod-1",
      name: "Rose Explorer",
      image_url: "/img.jpg",
      stock_quantity: 120,
      in_transit: false,
      price_rub: 155.5,
      pack_quantity: 25,
    });
    expect(merged.priceRub).toBe(155.5);
    expect(merged.packQuantity).toBe(25);
    expect(merged.productId).toBe("prod-1");
    expect(merged.stockQuantity).toBe(120);
    expect(merged.productName).toBe("Rose Explorer");
  });

  it("keeps characteristic in product name after resolve", () => {
    const merged = applyResolvedCartLine(
      {
        ...baseLine,
        productName: "Rose · 60 см",
        variantLabel: "60 см",
      },
      {
        link_id: "link-1",
        product_id: "prod-1",
        name: "Rose",
        image_url: null,
        stock_quantity: 50,
        in_transit: false,
        price_rub: 100,
        pack_quantity: 25,
        growth_cm: 60,
      },
    );
    expect(merged.productName).toBe("Rose · 60 см");
    expect(merged.variantLabel).toBe("60 см");
  });

  it("adds characteristic from resolve when line had none", () => {
    const merged = applyResolvedCartLine(baseLine, {
      link_id: "link-1",
      product_id: "prod-1",
      name: "Rose",
      image_url: null,
      stock_quantity: 50,
      in_transit: false,
      price_rub: 100,
      pack_quantity: 25,
      characteristic_name: "60 см",
      growth_cm: 60,
    });
    expect(merged.productName).toBe("Rose · 60 см");
    expect(merged.variantLabel).toBe("60 см");
  });

  it("coerces Decimal JSON string prices from resolve-links", () => {
    const merged = applyResolvedCartLine(baseLine, {
      link_id: "link-1",
      product_id: "prod-1",
      name: "Rose",
      image_url: null,
      stock_quantity: 50,
      in_transit: false,
      price_rub: "175.50",
      pack_quantity: 25,
    });
    expect(merged.priceRub).toBe(175.5);
  });

  it("does not overwrite preorder stock from warehouse row", () => {
    const merged = applyResolvedCartLine(
      { ...baseLine, isPreorder: true, stockQuantity: 40 },
      {
        link_id: "link-1",
        product_id: "prod-1",
        name: "Rose",
        image_url: null,
        stock_quantity: 120,
        in_transit: true,
        price_rub: 99,
        pack_quantity: 25,
      },
    );
    expect(merged.stockQuantity).toBe(40);
    expect(merged.priceRub).toBe(99);
  });

  it("stores max_preorder_quantity for transit rows", () => {
    const merged = applyResolvedCartLine(
      { ...baseLine, isPreorder: true, stockQuantity: 40 },
      {
        link_id: "link-1",
        product_id: "prod-1",
        name: "Rose",
        image_url: null,
        stock_quantity: 120,
        in_transit: true,
        price_rub: 99,
        pack_quantity: 25,
        max_preorder_quantity: 50,
      },
    );
    expect(merged.maxPreorderQuantity).toBe(50);
    expect(merged.inTransitAvailable).toBe(true);
  });

  it("stores in_transit=false when supply ended", () => {
    const merged = applyResolvedCartLine(
      { ...baseLine, isPreorder: true, stockQuantity: 40, inTransitAvailable: true },
      {
        link_id: "link-1",
        product_id: "prod-1",
        name: "Rose",
        image_url: null,
        stock_quantity: 120,
        in_transit: false,
        price_rub: 99,
        pack_quantity: 25,
      },
    );
    expect(merged.inTransitAvailable).toBe(false);
  });
});

describe("resolvedCartLineChanged", () => {
  it("detects price drift", () => {
    const after = { ...baseLine, priceRub: 200 };
    expect(resolvedCartLineChanged(baseLine, after)).toBe(true);
  });
});
