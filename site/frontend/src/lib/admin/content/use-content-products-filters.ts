"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import {
  contentProductsFiltersToSearchParams,
  emptyContentProductsFilters,
  parseContentProductsFilters,
  type ContentProductsFilters,
} from "./products-filters";

function parsePage(params: URLSearchParams): number {
  const raw = params.get("page");
  if (!raw) {
    return 1;
  }
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

function pushQuery(
  router: ReturnType<typeof useRouter>,
  pathname: string,
  filterParams: URLSearchParams,
  page: number,
) {
  const params = new URLSearchParams(filterParams);
  if (page > 1) {
    params.set("page", String(page));
  } else {
    params.delete("page");
  }
  const qs = params.toString();
  router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
}

export function useContentProductsFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(
    () => parseContentProductsFilters(searchParams),
    [searchParams],
  );

  const page = useMemo(() => parsePage(searchParams), [searchParams]);

  const setFilters = useCallback(
    (next: ContentProductsFilters, opts?: { page?: number }) => {
      const filterParams = contentProductsFiltersToSearchParams(next);
      pushQuery(router, pathname, filterParams, opts?.page ?? 1);
    },
    [pathname, router],
  );

  const setPage = useCallback(
    (nextPage: number) => {
      const filterParams = contentProductsFiltersToSearchParams(filters);
      pushQuery(router, pathname, filterParams, Math.max(1, nextPage));
    },
    [filters, pathname, router],
  );

  const patchFilters = useCallback(
    (patch: Partial<ContentProductsFilters>) => {
      setFilters({ ...filters, ...patch }, { page: 1 });
    },
    [filters, setFilters],
  );

  const resetFilters = useCallback(() => {
    setFilters(emptyContentProductsFilters(), { page: 1 });
  }, [setFilters]);

  return { filters, page, setFilters, patchFilters, resetFilters, setPage };
}
