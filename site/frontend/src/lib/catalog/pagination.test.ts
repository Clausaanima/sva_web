import { describe, expect, it } from "vitest";

import { catalogPageCount } from "./pagination";

describe("catalogPageCount", () => {
  it("returns at least 1 for empty catalog", () => {
    expect(catalogPageCount(0, 20)).toBe(1);
  });

  it("computes pages for grid chunk size", () => {
    expect(catalogPageCount(250, 200)).toBe(2);
  });
});
