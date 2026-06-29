import { describe, expect, it } from "vitest";

import { emptyCatalogFilters } from "@/lib/catalog/filters";

import { queryKeys } from "./query-keys";

describe("queryKeys", () => {
  it("catalog list key is stable for same filters", () => {
    const filters = { ...emptyCatalogFilters(), q: "роза" };
    const a = queryKeys.catalog.list(filters, "in_stock", 1, 50);
    const b = queryKeys.catalog.list(filters, "in_stock", 1, 50);
    expect(a).toEqual(b);
  });

  it("catalog list key changes when page changes", () => {
    const filters = emptyCatalogFilters();
    const a = queryKeys.catalog.list(filters, "in_stock", 1, 50);
    const b = queryKeys.catalog.list(filters, "in_stock", 2, 50);
    expect(a).not.toEqual(b);
  });

  it("me root matches session cache predicate", () => {
    expect(queryKeys.me.all[0]).toBe("me");
    expect(queryKeys.orders.list[0]).toBe("orders");
  });
});
