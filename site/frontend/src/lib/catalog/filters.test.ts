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
});

describe("catalogFiltersToSearchParams", () => {
  it("round-trips q in URL", () => {
    const params = catalogFiltersToSearchParams({
      ...emptyCatalogFilters(),
      q: "Red Naomi",
    });
    expect(params.get("q")).toBe("Red Naomi");
  });
});

describe("countActiveFilters", () => {
  it("counts search as active filter", () => {
    const n = countActiveFilters({ ...emptyCatalogFilters(), q: "роза" });
    expect(n).toBe(1);
  });
});
