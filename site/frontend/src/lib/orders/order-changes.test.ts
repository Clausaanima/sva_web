import { describe, expect, it } from "vitest";

import { orderChangeLabel } from "./order-changes";

describe("orderChangeLabel", () => {
  it("maps known change types to Russian labels", () => {
    expect(orderChangeLabel("item_canceled")).toBe("Позиция отменена");
    expect(orderChangeLabel("qty_changed")).toBe("Изменено количество");
  });

  it("falls back to raw type", () => {
    expect(orderChangeLabel("custom")).toBe("custom");
  });
});
