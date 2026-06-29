import { ApiError } from "@/lib/api/client";
import { apiParams } from "@/lib/api/request-params";

import { buildFilterOptionsFromCatalogItems } from "./build-filter-options";
import type { CatalogScope } from "./catalog-scope";
import {
  type CatalogFiltersApiResponse,
  toFilterOptions,
} from "./fetch-filter-options-shared";
import type { CatalogFilterOptions } from "./filter-options";
import type { CatalogListResult } from "./normalize";
import type { CatalogProduct } from "./types";

export type { CatalogFiltersApiResponse } from "./fetch-filter-options-shared";

function parseCatalogItems(data: unknown): CatalogProduct[] {
  if (Array.isArray(data)) {
    return data as CatalogProduct[];
  }
  if (data && typeof data === "object" && "items" in data) {
    return (data as CatalogListResult).items ?? [];
  }
  return [];
}

async function fetchItemsFromCatalogList(
  client: ReturnType<typeof import("@/lib/api/client").createApiClient>,
  scope: CatalogScope,
): Promise<CatalogProduct[]> {
  const listRes = await client.GET("/api/v1/catalog", {
    params: {
      ...apiParams().params,
      query: { scope, limit: 200, offset: 0 },
    },
  });
  if (!listRes.response.ok || !listRes.data) {
    return [];
  }
  return parseCatalogItems(listRes.data);
}

async function fetchFacetsFromApi(
  client: ReturnType<typeof import("@/lib/api/client").createApiClient>,
  scope: CatalogScope,
): Promise<CatalogFilterOptions | null> {
  const { data, error, response } = await client.GET(
    "/api/v1/meta/catalog/filters",
    {
      params: {
        ...apiParams().params,
        query: { scope },
      },
    },
  );
  if (error || !response.ok || !data) {
    return null;
  }
  const body = data as CatalogFiltersApiResponse;
  if (!Array.isArray(body.categories) || body.categories.length === 0) {
    return null;
  }
  return toFilterOptions(body);
}

export async function fetchCatalogFilterOptions(
  client: ReturnType<typeof import("@/lib/api/client").createApiClient>,
  scope: CatalogScope,
): Promise<CatalogFilterOptions> {
  const fromApi = await fetchFacetsFromApi(client, scope);
  if (fromApi) {
    return fromApi;
  }

  try {
    const items = await fetchItemsFromCatalogList(client, scope);
    if (items.length > 0) {
      const fromList = buildFilterOptionsFromCatalogItems(items);
      if (fromList.categories.length > 0) {
        return fromList;
      }
    }
  } catch (e) {
    if (e instanceof ApiError) {
      throw new Error(e.body.message ?? e.message);
    }
    throw e;
  }

  throw new Error(
    "Не удалось загрузить фильтры каталога. Проверьте, что сервер приложения запущен.",
  );
}
