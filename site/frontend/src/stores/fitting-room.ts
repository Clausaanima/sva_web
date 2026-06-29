import { create } from "zustand";

import { revokeCutoutUrl } from "@/lib/fitting-room/ai-remove-bg";
import { defaultScaleFromGrowth } from "@/lib/fitting-room/harmony";
import type { FittingRoomItem } from "@/lib/fitting-room/types";
import type { CartLine } from "@/stores/cart";
import { resolveCartLineProductId } from "@/lib/cart/line-detail";
import type { CatalogProduct } from "@/lib/catalog/types";

function newId(): string {
  return crypto.randomUUID();
}

type FittingRoomState = {
  items: FittingRoomItem[];
  addFromProduct: (product: CatalogProduct, variantLabel?: string | null, growthCm?: number | null) => void;
  addFromCartLines: (lines: CartLine[]) => void;
  remove: (id: string) => void;
  clear: () => void;
  setScale: (id: string, scale: number) => void;
  moveLayer: (id: string, direction: "up" | "down") => void;
  setCutout: (id: string, cutoutUrl: string | null) => void;
  clearCutouts: () => void;
};

export const useFittingRoomStore = create<FittingRoomState>((set) => ({
  items: [],

  addFromProduct: (product, variantLabel, growthCm) =>
    set((state) => {
      const scale = defaultScaleFromGrowth(growthCm);
      const maxZ = state.items.reduce((m, i) => Math.max(m, i.zIndex), 0);
      const item: FittingRoomItem = {
        id: newId(),
        productId: product.id,
        productName: product.name,
        imageUrl: product.image_url,
        colorName: product.color_name,
        country: product.country,
        variantLabel: variantLabel ?? null,
        growthCm: growthCm ?? null,
        scale,
        zIndex: maxZ + 1,
      };
      return { items: [...state.items, item] };
    }),

  addFromCartLines: (lines) =>
    set((state) => {
      let maxZ = state.items.reduce((m, i) => Math.max(m, i.zIndex), 0);
      const added: FittingRoomItem[] = [];
      for (const line of lines) {
        const productId = resolveCartLineProductId(line);
        if (!productId) continue;
        maxZ += 1;
        added.push({
          id: newId(),
          productId,
          productName: line.productName,
          imageUrl: line.imageUrl,
          colorName: null,
          country: null,
          variantLabel: null,
          growthCm: null,
          scale: 1,
          zIndex: maxZ,
        });
      }
      if (added.length === 0) return state;
      return { items: [...state.items, ...added] };
    }),

  remove: (id) =>
    set((state) => {
      const removed = state.items.find((i) => i.id === id);
      if (removed?.cutoutUrl) revokeCutoutUrl(removed.cutoutUrl);
      return { items: state.items.filter((i) => i.id !== id) };
    }),

  clear: () =>
    set((state) => {
      for (const i of state.items) {
        if (i.cutoutUrl) revokeCutoutUrl(i.cutoutUrl);
      }
      return { items: [] };
    }),

  setScale: (id, scale) =>
    set((state) => ({
      items: state.items.map((i) =>
        i.id === id ? { ...i, scale: Math.min(1.4, Math.max(0.6, scale)) } : i,
      ),
    })),

  moveLayer: (id, direction) =>
    set((state) => {
      const sorted = [...state.items].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((i) => i.id === id);
      if (idx < 0) return state;
      const swap = direction === "up" ? idx + 1 : idx - 1;
      if (swap < 0 || swap >= sorted.length) return state;
      const a = sorted[idx];
      const b = sorted[swap];
      const az = a.zIndex;
      return {
        items: state.items.map((i) => {
          if (i.id === a.id) return { ...i, zIndex: b.zIndex };
          if (i.id === b.id) return { ...i, zIndex: az };
          return i;
        }),
      };
    }),

  setCutout: (id, cutoutUrl) =>
    set((state) => ({
      items: state.items.map((i) => {
        if (i.id !== id) return i;
        if (i.cutoutUrl && i.cutoutUrl !== cutoutUrl) {
          revokeCutoutUrl(i.cutoutUrl);
        }
        return { ...i, cutoutUrl };
      }),
    })),

  clearCutouts: () =>
    set((state) => {
      for (const i of state.items) {
        if (i.cutoutUrl) revokeCutoutUrl(i.cutoutUrl);
      }
      return {
        items: state.items.map((i) => ({ ...i, cutoutUrl: null })),
      };
    }),
}));
