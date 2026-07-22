import { fetchWithAuth } from "@/lib/api/authenticated-fetch";
import { ApiError } from "@/lib/api/client";

export type AdminContentOverview = {
  products_total: number;
  products_without_photo: number;
  products_inactive: number;
  faq_inactive_count: number;
  recent_audit: {
    action: string;
    actor_username: string;
    target_label: string;
    created_at: string;
  }[];
};

export type AdminProductListItem = {
  id: string;
  external_id_1c: string;
  name: string;
  category_id: string | null;
  category_name: string | null;
  pack_quantity: number;
  pack_type: string | null;
  has_photo: boolean;
  photo_count: number;
  is_hit: boolean;
  is_new: boolean;
  is_seasonal: boolean;
  is_active: boolean;
  synced_from_1c: boolean;
  updated_at: string | null;
};

export type AdminProductListResponse = {
  items: AdminProductListItem[];
  total: number;
  limit: number;
  offset: number;
};

export type AdminCategory = {
  id: string;
  external_id_1c: string | null;
  name: string;
  sort_order: number;
  is_active: boolean;
  product_count: number;
};

export type AdminFaqItem = {
  id: string;
  category: string;
  question: string;
  answer: string;
  sort_order: number;
  is_active: boolean;
  updated_at: string | null;
};

export type AdminBanner = {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string;
  link_url: string | null;
  sort_order: number;
  is_active: boolean;
  valid_from: string | null;
  valid_to: string | null;
  updated_at: string | null;
};

export type AdminBannerCreateBody = {
  title: string;
  subtitle?: string;
  image_url: string;
  link_url?: string;
  sort_order?: number;
  is_active?: boolean;
  valid_from?: string | null;
  valid_to?: string | null;
};

export type AdminBannerUpdateBody = {
  title?: string;
  subtitle?: string | null;
  image_url?: string;
  link_url?: string | null;
  sort_order?: number;
  is_active?: boolean;
  valid_from?: string | null;
  valid_to?: string | null;
};

export type AdminHomeStockCard = {
  id: string;
  title: string;
  price_label: string | null;
  image_url: string;
  link_url: string | null;
  sort_order: number;
  is_active: boolean;
  updated_at: string | null;
};

export type AdminHomeStockCardCreateBody = {
  title: string;
  price_label?: string;
  image_url: string;
  link_url?: string;
  sort_order?: number;
  is_active?: boolean;
};

export type AdminHomeStockCardUpdateBody = {
  title?: string;
  price_label?: string | null;
  image_url?: string;
  link_url?: string | null;
  sort_order?: number;
  is_active?: boolean;
};

export type AdminSeasonalityFlowerLink = {
  label: string;
  href: string;
};

export type AdminSeasonalityPost = {
  id: string;
  title: string;
  excerpt: string | null;
  body: string | null;
  image_url: string;
  section: "season" | "supply" | "trends";
  flower_links: AdminSeasonalityFlowerLink[];
  sort_order: number;
  is_active: boolean;
  valid_from: string | null;
  valid_to: string | null;
  updated_at: string | null;
};

export type AdminSeasonalityPostCreateBody = {
  title: string;
  excerpt?: string;
  body?: string;
  image_url: string;
  section?: "season" | "supply" | "trends";
  flower_links?: AdminSeasonalityFlowerLink[];
  sort_order?: number;
  is_active?: boolean;
  valid_from?: string | null;
  valid_to?: string | null;
};

export type AdminSeasonalityPostUpdateBody = {
  title?: string;
  excerpt?: string | null;
  body?: string | null;
  image_url?: string;
  section?: "season" | "supply" | "trends";
  flower_links?: AdminSeasonalityFlowerLink[];
  sort_order?: number;
  is_active?: boolean;
  valid_from?: string | null;
  valid_to?: string | null;
};

export type Admin1cNomenclatureSample = {
  external_id_1c: string;
  name: string;
  article?: string | null;
};

export type Admin1cNomenclaturePreview = {
  sync_type: string;
  file_name: string;
  products_total: number;
  prices_total: number;
  stocks_total: number;
  characteristics_total: number;
  errors: string[];
  sample: Admin1cNomenclatureSample[];
};

export type Admin1cNomenclatureImportResult = {
  sync_type: string;
  file_name: string;
  products_total: number;
  inserted: number;
  updated: number;
  prices_applied: number;
  stocks_applied: number;
  characteristics_applied: number;
  errors: string[];
  warnings: string[];
};

export type Admin1cSyncLogItem = {
  created_at: string;
  message: string;
  sync_type: string | null;
  status: string | null;
};

export type Admin1cSyncStatus = {
  recent: Admin1cSyncLogItem[];
};

export type AdminProductVariant = {
  link_id: string;
  growth_cm: number | null;
  size: string | null;
  weight_g: number | null;
  price_rub: number;
  stock_quantity: number;
  in_transit: boolean;
};

export type AdminProductDetail = AdminProductListItem & {
  color_name: string | null;
  country: string | null;
  description: string | null;
  vase_life_days: number | null;
  min_order_quantity: number;
  min_order_unit: string;
  pack_fields_editable: boolean;
  variants: AdminProductVariant[];
  main_image_url: string | null;
};

export type AdminProductImage = {
  id: string;
  image_path: string;
  is_main: boolean;
  sort_order: number;
};

export type AdminProductCreateBody = {
  name: string;
  category_id: string;
  pack_quantity: number;
  pack_type: string;
  color_name?: string;
  country?: string;
  description?: string;
  is_hit?: boolean;
  is_new?: boolean;
  is_seasonal?: boolean;
};

export type AdminProductUpdateBody = {
  name?: string;
  category_id?: string;
  color_name?: string | null;
  country?: string | null;
  description?: string | null;
  vase_life_days?: number | null;
  pack_quantity?: number;
  pack_type?: string;
  is_hit?: boolean;
  is_new?: boolean;
  is_seasonal?: boolean;
  is_active?: boolean;
};

async function contentFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetchWithAuth(path, init);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
  return json as T;
}

export async function fetchContentOverview(): Promise<AdminContentOverview> {
  return contentFetch("/api/v1/admin/content/overview");
}

export type AdminLinkTarget = {
  type: "page" | "category" | "product";
  label: string;
  href: string;
  hint: string;
};

export type AdminLinkTargetListResponse = {
  items: AdminLinkTarget[];
};

export async function searchAdminLinkTargets(
  q?: string,
  limit = 15,
): Promise<AdminLinkTargetListResponse> {
  const qs = new URLSearchParams();
  if (q?.trim()) qs.set("q", q.trim());
  qs.set("limit", String(limit));
  const suffix = qs.toString() ? `?${qs}` : "";
  return contentFetch(`/api/v1/admin/content/link-targets${suffix}`);
}

export async function resolveAdminLinkTarget(href: string): Promise<AdminLinkTarget> {
  const qs = new URLSearchParams({ href });
  return contentFetch(`/api/v1/admin/content/link-targets/resolve?${qs}`);
}

export type CmsMediaZone = "banners" | "seasonality" | "home-stock";

export async function uploadAdminCmsMedia(
  zone: CmsMediaZone,
  file: File,
): Promise<{ image_url: string }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetchWithAuth(`/api/v1/admin/content/media/${zone}`, {
    method: "POST",
    body: form,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
  return json as { image_url: string };
}

export async function fetchContentProducts(params?: {
  q?: string;
  category_id?: string;
  has_photo?: boolean;
  is_active?: boolean;
  is_hit?: boolean;
  is_new?: boolean;
  limit?: number;
  offset?: number;
}): Promise<AdminProductListResponse> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.category_id) qs.set("category_id", params.category_id);
  if (params?.has_photo !== undefined) {
    qs.set("has_photo", String(params.has_photo));
  }
  if (params?.is_active !== undefined) {
    qs.set("is_active", String(params.is_active));
  }
  if (params?.is_hit !== undefined) {
    qs.set("is_hit", String(params.is_hit));
  }
  if (params?.is_new !== undefined) {
    qs.set("is_new", String(params.is_new));
  }
  if (params?.limit !== undefined) qs.set("limit", String(params.limit));
  if (params?.offset !== undefined) qs.set("offset", String(params.offset));
  const q = qs.toString();
  return contentFetch(`/api/v1/admin/content/products${q ? `?${q}` : ""}`);
}

export async function fetchContentCategories(): Promise<AdminCategory[]> {
  return contentFetch("/api/v1/admin/content/categories");
}

export type AdminCategoryCreateBody = {
  name: string;
  sort_order?: number;
  is_active?: boolean;
};

export type AdminCategoryUpdateBody = {
  name?: string;
  sort_order?: number;
  is_active?: boolean;
};

export async function createContentCategory(
  body: AdminCategoryCreateBody,
): Promise<AdminCategory> {
  return contentFetch("/api/v1/admin/content/categories", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateContentCategory(
  categoryId: string,
  body: AdminCategoryUpdateBody,
): Promise<AdminCategory> {
  return contentFetch(`/api/v1/admin/content/categories/${categoryId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function deleteContentCategory(categoryId: string): Promise<void> {
  const res = await fetchWithAuth(
    `/api/v1/admin/content/categories/${categoryId}`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
}

export async function fetchContentFaq(params?: {
  category?: string;
  is_active?: boolean;
}): Promise<AdminFaqItem[]> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", params.category);
  if (params?.is_active !== undefined) {
    qs.set("is_active", String(params.is_active));
  }
  const q = qs.toString();
  return contentFetch(`/api/v1/admin/content/faq${q ? `?${q}` : ""}`);
}

export type AdminFaqCreateBody = {
  category: string;
  question: string;
  answer: string;
  sort_order?: number;
  is_active?: boolean;
};

export type AdminFaqUpdateBody = {
  category?: string;
  question?: string;
  answer?: string;
  sort_order?: number;
  is_active?: boolean;
};

export async function createContentFaq(
  body: AdminFaqCreateBody,
): Promise<AdminFaqItem> {
  return contentFetch("/api/v1/admin/content/faq", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateContentFaq(
  faqId: string,
  body: AdminFaqUpdateBody,
): Promise<AdminFaqItem> {
  return contentFetch(`/api/v1/admin/content/faq/${faqId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function deleteContentFaq(faqId: string): Promise<void> {
  const res = await fetchWithAuth(`/api/v1/admin/content/faq/${faqId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
}

export async function fetchContentBanners(params?: {
  is_active?: boolean;
}): Promise<AdminBanner[]> {
  const qs = new URLSearchParams();
  if (params?.is_active !== undefined) {
    qs.set("is_active", String(params.is_active));
  }
  const q = qs.toString();
  return contentFetch(`/api/v1/admin/content/banners${q ? `?${q}` : ""}`);
}

export async function createContentBanner(
  body: AdminBannerCreateBody,
): Promise<AdminBanner> {
  return contentFetch("/api/v1/admin/content/banners", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateContentBanner(
  bannerId: string,
  body: AdminBannerUpdateBody,
): Promise<AdminBanner> {
  return contentFetch(`/api/v1/admin/content/banners/${bannerId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function deleteContentBanner(bannerId: string): Promise<void> {
  const res = await fetchWithAuth(
    `/api/v1/admin/content/banners/${bannerId}`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
}

export async function fetchContentHomeStock(params?: {
  is_active?: boolean;
}): Promise<AdminHomeStockCard[]> {
  const qs = new URLSearchParams();
  if (params?.is_active !== undefined) {
    qs.set("is_active", String(params.is_active));
  }
  const q = qs.toString();
  return contentFetch(`/api/v1/admin/content/home-stock${q ? `?${q}` : ""}`);
}

export async function createContentHomeStockCard(
  body: AdminHomeStockCardCreateBody,
): Promise<AdminHomeStockCard> {
  return contentFetch("/api/v1/admin/content/home-stock", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateContentHomeStockCard(
  cardId: string,
  body: AdminHomeStockCardUpdateBody,
): Promise<AdminHomeStockCard> {
  return contentFetch(`/api/v1/admin/content/home-stock/${cardId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function deleteContentHomeStockCard(cardId: string): Promise<void> {
  const res = await fetchWithAuth(
    `/api/v1/admin/content/home-stock/${cardId}`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
}

export async function fetchContentSeasonality(params?: {
  is_active?: boolean;
}): Promise<AdminSeasonalityPost[]> {
  const qs = new URLSearchParams();
  if (params?.is_active !== undefined) {
    qs.set("is_active", String(params.is_active));
  }
  const q = qs.toString();
  return contentFetch(`/api/v1/admin/content/seasonality${q ? `?${q}` : ""}`);
}

export async function createContentSeasonalityPost(
  body: AdminSeasonalityPostCreateBody,
): Promise<AdminSeasonalityPost> {
  return contentFetch("/api/v1/admin/content/seasonality", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateContentSeasonalityPost(
  postId: string,
  body: AdminSeasonalityPostUpdateBody,
): Promise<AdminSeasonalityPost> {
  return contentFetch(`/api/v1/admin/content/seasonality/${postId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function deleteContentSeasonalityPost(postId: string): Promise<void> {
  const res = await fetchWithAuth(
    `/api/v1/admin/content/seasonality/${postId}`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
}

export type AdminSupplyScheduleDay = {
  date: string;
  tags: string[];
};

export async function fetchContentSupplySchedule(): Promise<AdminSupplyScheduleDay[]> {
  return contentFetch("/api/v1/admin/content/supply-schedule");
}

export async function upsertContentSupplyScheduleDay(
  scheduleDate: string,
  tags: string[],
): Promise<AdminSupplyScheduleDay> {
  return contentFetch(`/api/v1/admin/content/supply-schedule/${scheduleDate}`, {
    method: "PUT",
    body: JSON.stringify({ tags }),
  });
}

export async function fetchContentProduct(
  productId: string,
): Promise<AdminProductDetail> {
  return contentFetch(`/api/v1/admin/content/products/${productId}`);
}

export async function createContentProduct(
  body: AdminProductCreateBody,
): Promise<AdminProductDetail> {
  return contentFetch("/api/v1/admin/content/products", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateContentProduct(
  productId: string,
  body: AdminProductUpdateBody,
): Promise<AdminProductDetail> {
  return contentFetch(`/api/v1/admin/content/products/${productId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export type AdminProductBulkPatch = Pick<
  AdminProductUpdateBody,
  "is_active" | "category_id" | "is_hit" | "is_new" | "is_seasonal"
>;

export type AdminContentBulkResult = {
  updated: number;
  requested: number;
};

export type AdminProductBulkBody = AdminProductBulkPatch & {
  product_ids: string[];
};

export async function bulkUpdateContentProducts(
  productIds: string[],
  patch: AdminProductBulkPatch,
): Promise<AdminContentBulkResult> {
  return contentFetch<AdminContentBulkResult>("/api/v1/admin/content/products/bulk", {
    method: "POST",
    body: JSON.stringify({ product_ids: productIds, ...patch }),
  });
}

export type AdminFaqBulkPatch = {
  is_active?: boolean;
  category?: string;
};

export async function bulkUpdateContentFaq(
  faqIds: string[],
  patch: AdminFaqBulkPatch,
): Promise<AdminContentBulkResult> {
  return contentFetch<AdminContentBulkResult>("/api/v1/admin/content/faq/bulk", {
    method: "POST",
    body: JSON.stringify({ faq_ids: faqIds, ...patch }),
  });
}

export async function bulkUpdateContentBanners(
  bannerIds: string[],
  is_active: boolean,
): Promise<AdminContentBulkResult> {
  return contentFetch<AdminContentBulkResult>("/api/v1/admin/content/banners/bulk", {
    method: "POST",
    body: JSON.stringify({ banner_ids: bannerIds, is_active }),
  });
}

export async function fetchContentProductImages(
  productId: string,
): Promise<AdminProductImage[]> {
  return contentFetch(`/api/v1/admin/content/products/${productId}/images`);
}

export async function uploadContentProductImage(
  productId: string,
  file: File,
): Promise<AdminProductImage> {
  const res = await fetchWithAuth(
    `/api/v1/admin/content/products/${productId}/images`,
    {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file,
    },
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
  return json as AdminProductImage;
}

export async function reorderContentProductImages(
  productId: string,
  imageIds: string[],
): Promise<AdminProductImage[]> {
  return contentFetch(
    `/api/v1/admin/content/products/${productId}/images/order`,
    {
      method: "PATCH",
      body: JSON.stringify({ image_ids: imageIds }),
    },
  );
}

export async function patchContentProductImage(
  productId: string,
  imageId: string,
  body: { is_main?: boolean },
): Promise<AdminProductImage> {
  return contentFetch(
    `/api/v1/admin/content/products/${productId}/images/${imageId}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
  );
}

export async function deleteContentProductImage(
  productId: string,
  imageId: string,
): Promise<void> {
  const res = await fetchWithAuth(
    `/api/v1/admin/content/products/${productId}/images/${imageId}`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
}

async function upload1cJson<T>(path: string, file: File): Promise<T> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetchWithAuth(path, { method: "POST", body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
  return json as T;
}

export function fetchSync1cStatus(): Promise<Admin1cSyncStatus> {
  return contentFetch("/api/v1/admin/content/sync/1c/status");
}

export function preview1cNomenclature(
  file: File,
): Promise<Admin1cNomenclaturePreview> {
  return upload1cJson(
    "/api/v1/admin/content/sync/1c/nomenclature/preview",
    file,
  );
}

export function import1cNomenclature(
  file: File,
): Promise<Admin1cNomenclatureImportResult> {
  return upload1cJson(
    "/api/v1/admin/content/sync/1c/nomenclature/import",
    file,
  );
}
