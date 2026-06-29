const PAGE_SIZE = 50;

export type ContentProductsFilters = {
  q: string;
  category: string;
  hasPhoto: boolean | null;
  isHit: boolean;
  isNew: boolean;
  inactive: boolean;
};

export const emptyContentProductsFilters = (): ContentProductsFilters => ({
  q: "",
  category: "",
  hasPhoto: null,
  isHit: false,
  isNew: false,
  inactive: false,
});

function parseBoolParam(
  params: URLSearchParams,
  key: string,
): boolean | null {
  const raw = params.get(key);
  if (raw === null || raw === "") {
    return null;
  }
  if (raw === "true" || raw === "1") {
    return true;
  }
  if (raw === "false" || raw === "0") {
    return false;
  }
  return null;
}

export function parseContentProductsFilters(
  params: URLSearchParams,
): ContentProductsFilters {
  const hasPhoto = parseBoolParam(params, "has_photo");
  const isActive = parseBoolParam(params, "is_active");

  const flagsParam =
    params
      .get("flags")
      ?.split(",")
      .map((s) => s.trim())
      .filter(Boolean) ?? [];

  return {
    q: params.get("q")?.trim() ?? "",
    category: params.get("category")?.trim() ?? "",
    hasPhoto,
    isHit: params.get("hit") === "1" || flagsParam.includes("hit"),
    isNew: params.get("new") === "1" || flagsParam.includes("new"),
    inactive: isActive === false || params.get("inactive") === "1",
  };
}

export function contentProductsFiltersToSearchParams(
  filters: ContentProductsFilters,
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) {
    params.set("q", filters.q);
  }
  if (filters.category) {
    params.set("category", filters.category);
  }
  if (filters.hasPhoto === true) {
    params.set("has_photo", "true");
  } else if (filters.hasPhoto === false) {
    params.set("has_photo", "false");
  }
  if (filters.isHit) {
    params.set("hit", "1");
  }
  if (filters.isNew) {
    params.set("new", "1");
  }
  if (filters.inactive) {
    params.set("is_active", "false");
  }
  return params;
}

export function contentProductsQueryParams(
  filters: ContentProductsFilters,
  page: number,
): {
  q?: string;
  category_id?: string;
  has_photo?: boolean;
  is_active?: boolean;
  is_hit?: boolean;
  is_new?: boolean;
  limit: number;
  offset: number;
} {
  const params: ReturnType<typeof contentProductsQueryParams> = {
    limit: PAGE_SIZE,
    offset: (Math.max(1, page) - 1) * PAGE_SIZE,
  };
  if (filters.q) {
    params.q = filters.q;
  }
  if (filters.category) {
    params.category_id = filters.category;
  }
  if (filters.hasPhoto !== null) {
    params.has_photo = filters.hasPhoto;
  }
  if (filters.inactive) {
    params.is_active = false;
  }
  if (filters.isHit) {
    params.is_hit = true;
  }
  if (filters.isNew) {
    params.is_new = true;
  }
  return params;
}

export { PAGE_SIZE as CONTENT_PRODUCTS_PAGE_SIZE };

export function contentProductsPageCount(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}
