import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import type { CatalogFiltersState } from "@/lib/catalog/filters";

/** Корни для session-cache / invalidateQueries по домену */
export const QUERY_ROOT = {
  catalog: "catalog",
  me: "me",
  clients: "clients",
  orders: "orders",
  faq: "faq",
  company: "company",
  public: "public",
} as const;

export const queryKeys = {
  catalog: {
    all: [QUERY_ROOT.catalog] as const,
    filters: (scope: CatalogScope) =>
      [QUERY_ROOT.catalog, "filters", scope] as const,
    list: (
      filters: CatalogFiltersState,
      scope: CatalogScope,
      page: number,
      pageSize: number,
    ) =>
      [QUERY_ROOT.catalog, "list", scope, filters, page, pageSize] as const,
    product: (productId: string, scope: CatalogScope) =>
      [QUERY_ROOT.catalog, "product", scope, productId] as const,
    variants: (productId: string, scope: CatalogScope) =>
      [QUERY_ROOT.catalog, "variants", scope, productId] as const,
    images: (productId: string | undefined) =>
      [QUERY_ROOT.catalog, "images", productId] as const,
  },
  faq: {
    list: [QUERY_ROOT.faq, "list"] as const,
  },
  banners: {
    list: ["banners", "list"] as const,
  },
  homeStock: {
    list: ["home-stock", "list"] as const,
  },
  seasonality: {
    list: ["seasonality", "list"] as const,
  },
  company: {
    stats: [QUERY_ROOT.company, "stats"] as const,
  },
  public: {
    managers: [QUERY_ROOT.public, "managers"] as const,
  },
  me: {
    all: [QUERY_ROOT.me] as const,
    manager: [QUERY_ROOT.me, "manager"] as const,
    stats: [QUERY_ROOT.me, "stats"] as const,
  },
  clients: {
    list: [QUERY_ROOT.clients, "list"] as const,
  },
  orders: {
    all: [QUERY_ROOT.orders] as const,
    list: [QUERY_ROOT.orders, "list"] as const,
    detail: (orderId: string | undefined) =>
      [QUERY_ROOT.orders, "detail", orderId] as const,
  },
  admin: {
    content: {
      overview: ["admin", "content", "overview"] as const,
      products: (params: Record<string, unknown>) =>
        ["admin", "content", "products", params] as const,
      categories: ["admin", "content", "categories"] as const,
      faq: (params: Record<string, unknown>) =>
        ["admin", "content", "faq", params] as const,
      productDetail: (productId: string) =>
        ["admin", "content", "product", productId] as const,
      productImages: (productId: string) =>
        ["admin", "content", "product", productId, "images"] as const,
      banners: (params: Record<string, unknown>) =>
        ["admin", "content", "banners", params] as const,
      homeStock: (params: Record<string, unknown>) =>
        ["admin", "content", "home-stock", params] as const,
      seasonality: (params: Record<string, unknown>) =>
        ["admin", "content", "seasonality", params] as const,
    },
  },
} as const;

/** @deprecated Используйте queryKeys.catalog.filters */
export const catalogFiltersQueryKey = queryKeys.catalog.filters;

/** @deprecated Используйте queryKeys.catalog.list */
export const catalogListQueryKey = queryKeys.catalog.list;

/** @deprecated Используйте queryKeys.catalog.product */
export const catalogProductQueryKey = queryKeys.catalog.product;

/** @deprecated Используйте queryKeys.catalog.variants */
export const catalogVariantsQueryKey = queryKeys.catalog.variants;
