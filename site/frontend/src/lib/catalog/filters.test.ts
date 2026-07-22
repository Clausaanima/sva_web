import { describe, expect, it } from "vitest";

import {
  catalogFiltersToSearchParams,
  countActiveFilters,
  emptyCatalogFilters,
  filtersToApiQuery,
  parseCatalogFilters,
} from "./filters";

describe("parseCatalogFilters", () => {
  it("parses search query q", () => {
    const params = new URLSearchParams("q=эустома+ми&category=a1");
    const filters = parseCatalogFilters(params);
    expect(filters.q).toBe("эустома ми");
    expect(filters.categoryId).toBe("a1");
  });

  it("returns null q when absent", () => {
    expect(parseCatalogFilters(new URLSearchParams()).q).toBeNull();
  });
});

describe("filtersToApiQuery", () => {
  it("maps q to API param", () => {
    const query = filtersToApiQuery({ ...emptyCatalogFilters(), q: "rose" });
    expect(query.q).toBe("rose");
  });

  it("maps sort to API param", () => {
    const query = filtersToApiQuery({
      ...emptyCatalogFilters(),
      sort: "price_asc",
    });
    expect(query.sort).toBe("price_asc");
  });

  it("maps neededDate to arrival_to only for transit", () => {
    const filters = {
      ...emptyCatalogFilters(),
      neededDate: "2026-07-21",
    };
    expect(filtersToApiQuery(filters, "in_stock").arrival_to).toBeUndefined();
    expect(filtersToApiQuery(filters, "transit").arrival_to).toBe("2026-07-21");
  });
});

describe("catalogFiltersToSearchParams", () => {
  it("round-trips q in URL", () => {
    const params = catalogFiltersToSearchParams({
      ...emptyCatalogFilters(),
      q: "Red Naomi",
    });
    expect(params.get("q")).toBe("Red Naomi");
  });

  it("round-trips needed date", () => {
    const params = catalogFiltersToSearchParams({
      ...emptyCatalogFilters(),
      neededDate: "2026-07-21",
    });
    expect(params.get("needed")).toBe("2026-07-21");
    expect(parseCatalogFilters(params).neededDate).toBe("2026-07-21");
  });
});

describe("countActiveFilters", () => {
  it("counts search as active filter", () => {
    const n = countActiveFilters({ ...emptyCatalogFilters(), q: "роза" });
    expect(n).toBe(1);
  });

  it("counts neededDate as active filter", () => {
    const n = countActiveFilters({
      ...emptyCatalogFilters(),
      neededDate: "2026-07-21",
    });
    expect(n).toBe(1);
  });
});
