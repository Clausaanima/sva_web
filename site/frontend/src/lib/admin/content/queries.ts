"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

import type {
  AdminBannerCreateBody,
  AdminBannerUpdateBody,
  AdminCategoryCreateBody,
  AdminCategoryUpdateBody,
  AdminFaqCreateBody,
  AdminFaqUpdateBody,
  AdminHomeStockCardCreateBody,
  AdminHomeStockCardUpdateBody,
  AdminProductCreateBody,
  AdminProductUpdateBody,
  AdminSeasonalityPostCreateBody,
  AdminSeasonalityPostUpdateBody,
} from "./api";
import {
  createContentBanner,
  createContentCategory,
  createContentFaq,
  createContentHomeStockCard,
  createContentProduct,
  createContentSeasonalityPost,
  deleteContentBanner,
  deleteContentCategory,
  deleteContentFaq,
  deleteContentHomeStockCard,
  deleteContentProductImage,
  deleteContentSeasonalityPost,
  fetchContentBanners,
  fetchContentCategories,
  fetchContentFaq,
  fetchContentHomeStock,
  fetchContentOverview,
  fetchContentProduct,
  fetchContentProductImages,
  fetchContentProducts,
  fetchContentSeasonality,
  fetchContentSupplySchedule,
  patchContentProductImage,
  reorderContentProductImages,
  updateContentBanner,
  updateContentCategory,
  updateContentFaq,
  updateContentHomeStockCard,
  updateContentProduct,
  updateContentSeasonalityPost,
  uploadContentProductImage,
  upsertContentSupplyScheduleDay,
  fetchSync1cStatus,
  preview1cNomenclature,
  import1cNomenclature,
} from "./api";

function invalidateBannerQueries(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ["admin", "content", "banners"] });
  void qc.invalidateQueries({ queryKey: queryKeys.banners.list });
}

function invalidateHomeStockQueries(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ["admin", "content", "home-stock"] });
  void qc.invalidateQueries({ queryKey: queryKeys.homeStock.list });
}

function invalidateSeasonalityQueries(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ["admin", "content", "seasonality"] });
  void qc.invalidateQueries({ queryKey: ["admin", "content", "supply-schedule"] });
  void qc.invalidateQueries({ queryKey: queryKeys.seasonality.list });
}

function invalidateCategoryQueries(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: queryKeys.admin.content.categories });
  void qc.invalidateQueries({ queryKey: queryKeys.admin.content.overview });
  void qc.invalidateQueries({ queryKey: queryKeys.catalog.all });
}

function invalidateFaqQueries(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ["admin", "content", "faq"] });
  void qc.invalidateQueries({ queryKey: queryKeys.faq.list });
  void qc.invalidateQueries({ queryKey: queryKeys.admin.content.overview });
}

function invalidateProductQueries(qc: ReturnType<typeof useQueryClient>, productId: string) {
  void qc.invalidateQueries({ queryKey: queryKeys.admin.content.overview });
  void qc.invalidateQueries({ queryKey: ["admin", "content", "products"] });
  void qc.invalidateQueries({
    queryKey: queryKeys.admin.content.productDetail(productId),
  });
  void qc.invalidateQueries({
    queryKey: queryKeys.admin.content.productImages(productId),
  });
  void qc.invalidateQueries({
    queryKey: queryKeys.catalog.images(productId),
  });
  void qc.invalidateQueries({ queryKey: queryKeys.catalog.all });
}

export function useContentOverview() {
  return useQuery({
    queryKey: queryKeys.admin.content.overview,
    queryFn: fetchContentOverview,
    ...cacheOptions(CACHE_MS.ME),
  });
}

export function useContentProducts(params?: {
  q?: string;
  category_id?: string;
  has_photo?: boolean;
  is_active?: boolean;
  is_hit?: boolean;
  is_new?: boolean;
  limit?: number;
  offset?: number;
}) {
  return useQuery({
    queryKey: queryKeys.admin.content.products(params ?? {}),
    queryFn: () => fetchContentProducts(params),
    placeholderData: keepPreviousData,
    ...cacheOptions(CACHE_MS.CATALOG_LIST),
  });
}

export function useContentCategories() {
  return useQuery({
    queryKey: queryKeys.admin.content.categories,
    queryFn: fetchContentCategories,
    ...cacheOptions(CACHE_MS.CATALOG_LIST),
  });
}

export function useContentBanners(params?: { is_active?: boolean }) {
  return useQuery({
    queryKey: queryKeys.admin.content.banners(params ?? {}),
    queryFn: () => fetchContentBanners(params),
    ...cacheOptions(CACHE_MS.CATALOG_LIST),
  });
}

export function useContentFaq(params?: { category?: string; is_active?: boolean }) {
  return useQuery({
    queryKey: queryKeys.admin.content.faq(params ?? {}),
    queryFn: () => fetchContentFaq(params),
    ...cacheOptions(CACHE_MS.FAQ),
  });
}

export function useContentProduct(productId: string) {
  return useQuery({
    queryKey: queryKeys.admin.content.productDetail(productId),
    queryFn: () => fetchContentProduct(productId),
    enabled: Boolean(productId),
    ...cacheOptions(CACHE_MS.CATALOG_PRODUCT),
  });
}

export function useContentProductImages(productId: string) {
  return useQuery({
    queryKey: queryKeys.admin.content.productImages(productId),
    queryFn: () => fetchContentProductImages(productId),
    enabled: Boolean(productId),
    ...cacheOptions(CACHE_MS.CATALOG_IMAGES),
  });
}

export function useCreateContentProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminProductCreateBody) => createContentProduct(body),
    onSuccess: (data) => {
      invalidateProductQueries(qc, data.id);
    },
  });
}

export function useUpdateContentProduct(productId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminProductUpdateBody) =>
      updateContentProduct(productId, body),
    onSuccess: () => {
      invalidateProductQueries(qc, productId);
    },
  });
}

export function useUploadContentProductImage(productId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadContentProductImage(productId, file),
    onSuccess: () => {
      invalidateProductQueries(qc, productId);
    },
  });
}

export function useReorderContentProductImages(productId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (imageIds: string[]) =>
      reorderContentProductImages(productId, imageIds),
    onSuccess: () => {
      invalidateProductQueries(qc, productId);
    },
  });
}

export function useSetMainContentProductImage(productId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (imageId: string) =>
      patchContentProductImage(productId, imageId, { is_main: true }),
    onSuccess: () => {
      invalidateProductQueries(qc, productId);
    },
  });
}

export function useDeleteContentProductImage(productId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (imageId: string) =>
      deleteContentProductImage(productId, imageId),
    onSuccess: () => {
      invalidateProductQueries(qc, productId);
    },
  });
}

export function useCreateContentFaq() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminFaqCreateBody) => createContentFaq(body),
    onSuccess: () => {
      invalidateFaqQueries(qc);
    },
  });
}

export function useUpdateContentFaq() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      faqId,
      body,
    }: {
      faqId: string;
      body: AdminFaqUpdateBody;
    }) => updateContentFaq(faqId, body),
    onSuccess: () => {
      invalidateFaqQueries(qc);
    },
  });
}

export function useDeleteContentFaq() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (faqId: string) => deleteContentFaq(faqId),
    onSuccess: () => {
      invalidateFaqQueries(qc);
    },
  });
}

export function useCreateContentCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminCategoryCreateBody) => createContentCategory(body),
    onSuccess: () => {
      invalidateCategoryQueries(qc);
    },
  });
}

export function useUpdateContentCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      categoryId,
      body,
    }: {
      categoryId: string;
      body: AdminCategoryUpdateBody;
    }) => updateContentCategory(categoryId, body),
    onSuccess: () => {
      invalidateCategoryQueries(qc);
    },
  });
}

export function useDeleteContentCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (categoryId: string) => deleteContentCategory(categoryId),
    onSuccess: () => {
      invalidateCategoryQueries(qc);
    },
  });
}

export function useCreateContentBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminBannerCreateBody) => createContentBanner(body),
    onSuccess: () => {
      invalidateBannerQueries(qc);
    },
  });
}

export function useUpdateContentBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      bannerId,
      body,
    }: {
      bannerId: string;
      body: AdminBannerUpdateBody;
    }) => updateContentBanner(bannerId, body),
    onSuccess: () => {
      invalidateBannerQueries(qc);
    },
  });
}

export function useDeleteContentBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (bannerId: string) => deleteContentBanner(bannerId),
    onSuccess: () => {
      invalidateBannerQueries(qc);
    },
  });
}

export function useContentHomeStock(params?: { is_active?: boolean }) {
  return useQuery({
    queryKey: queryKeys.admin.content.homeStock(params ?? {}),
    queryFn: () => fetchContentHomeStock(params),
    ...cacheOptions(CACHE_MS.CATALOG_LIST),
  });
}

export function useCreateContentHomeStockCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminHomeStockCardCreateBody) =>
      createContentHomeStockCard(body),
    onSuccess: () => {
      invalidateHomeStockQueries(qc);
    },
  });
}

export function useUpdateContentHomeStockCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      cardId,
      body,
    }: {
      cardId: string;
      body: AdminHomeStockCardUpdateBody;
    }) => updateContentHomeStockCard(cardId, body),
    onSuccess: () => {
      invalidateHomeStockQueries(qc);
    },
  });
}

export function useDeleteContentHomeStockCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (cardId: string) => deleteContentHomeStockCard(cardId),
    onSuccess: () => {
      invalidateHomeStockQueries(qc);
    },
  });
}

export function useContentSeasonality(params?: { is_active?: boolean }) {
  return useQuery({
    queryKey: queryKeys.admin.content.seasonality(params ?? {}),
    queryFn: () => fetchContentSeasonality(params),
    ...cacheOptions(CACHE_MS.DEFAULT),
  });
}

export function useCreateContentSeasonalityPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminSeasonalityPostCreateBody) =>
      createContentSeasonalityPost(body),
    onSuccess: () => {
      invalidateSeasonalityQueries(qc);
    },
  });
}

export function useUpdateContentSeasonalityPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      postId,
      body,
    }: {
      postId: string;
      body: AdminSeasonalityPostUpdateBody;
    }) => updateContentSeasonalityPost(postId, body),
    onSuccess: () => {
      invalidateSeasonalityQueries(qc);
    },
  });
}

export function useDeleteContentSeasonalityPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (postId: string) => deleteContentSeasonalityPost(postId),
    onSuccess: () => {
      invalidateSeasonalityQueries(qc);
    },
  });
}

export function useContentSupplySchedule() {
  return useQuery({
    queryKey: ["admin", "content", "supply-schedule"],
    queryFn: fetchContentSupplySchedule,
    ...cacheOptions(CACHE_MS.DEFAULT),
  });
}

export function useUpsertContentSupplyScheduleDay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      scheduleDate,
      tags,
    }: {
      scheduleDate: string;
      tags: string[];
    }) => upsertContentSupplyScheduleDay(scheduleDate, tags),
    onSuccess: () => {
      invalidateSeasonalityQueries(qc);
    },
  });
}

export function useSync1cStatus() {
  return useQuery({
    queryKey: ["admin", "content", "sync-1c", "status"],
    queryFn: fetchSync1cStatus,
    ...cacheOptions(CACHE_MS.DEFAULT),
  });
}

export function usePreview1cNomenclature() {
  return useMutation({
    mutationFn: (file: File) => preview1cNomenclature(file),
  });
}

export function useImport1cNomenclature() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => import1cNomenclature(file),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "content", "products"] });
      void qc.invalidateQueries({ queryKey: ["admin", "content", "overview"] });
      void qc.invalidateQueries({ queryKey: ["admin", "content", "sync-1c"] });
    },
  });
}
