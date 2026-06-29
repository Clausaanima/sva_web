import { create } from "zustand";
import { persist } from "zustand/middleware";

import { fetchResolvedCartLines } from "@/lib/cart/enrich-cart-lines";
import { resolveCartLineProductId } from "@/lib/cart/line-detail";
import {
  clampCartLineQuantity,
  DEFAULT_PACK_QUANTITY,
} from "@/lib/catalog/packing";

export type CartLine = {
  linkId: string;
  /** UUID товара для PDP `/catalog/[id]`. */
  productId?: string;
  productName: string;
  imageUrl?: string | null;
  /** Актуальный остаток по link_id (склад), для строк «в наличии». */
  stockQuantity?: number;
  quantity: number;
  /** Стеблей в одной пачке (шаг +/−). */
  packQuantity: number;
  priceRub: number;
  isPreorder?: boolean;
};

type CartState = {
  lines: CartLine[];
  addLine: (line: CartLine) => void;
  setLineQuantity: (linkId: string, quantity: number) => void;
  removeLine: (linkId: string) => void;
  removeLines: (linkIds: string[]) => void;
  /** Дополняет productId из imageUrl для старых позиций в localStorage. */
  reconcileLines: () => void;
  updateLineMeta: (
    linkId: string,
    meta: Partial<
      Pick<CartLine, "productId" | "imageUrl" | "isPreorder" | "stockQuantity">
    >,
  ) => void;
  enrichLinesFromApi: (linkIds: string[]) => Promise<void>;
  clear: () => void;
};

function cappedLine(line: CartLine, quantity: number): CartLine | null {
  const packQuantity =
    line.packQuantity >= 1 ? line.packQuantity : DEFAULT_PACK_QUANTITY;
  const capped = clampCartLineQuantity(
    { ...line, packQuantity },
    quantity,
  );
  if (capped < 1) {
    return null;
  }
  return { ...line, packQuantity, quantity: capped };
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      addLine: (line) =>
        set((state) => {
          const idx = state.lines.findIndex((l) => l.linkId === line.linkId);
          if (idx >= 0) {
            const merged: CartLine = {
              ...state.lines[idx],
              quantity: state.lines[idx].quantity + line.quantity,
              packQuantity: line.packQuantity || state.lines[idx].packQuantity,
              productId: line.productId ?? state.lines[idx].productId,
              imageUrl: line.imageUrl ?? state.lines[idx].imageUrl,
              stockQuantity: line.stockQuantity ?? state.lines[idx].stockQuantity,
              isPreorder: line.isPreorder ?? state.lines[idx].isPreorder,
            };
            const applied = cappedLine(merged, merged.quantity);
            if (!applied) {
              return {
                lines: state.lines.filter((l) => l.linkId !== line.linkId),
              };
            }
            const next = [...state.lines];
            next[idx] = applied;
            return { lines: next };
          }
          const applied = cappedLine(line, line.quantity);
          if (!applied) {
            return state;
          }
          return { lines: [...state.lines, applied] };
        }),
      setLineQuantity: (linkId, quantity) =>
        set((state) => {
          if (quantity < 1) {
            return { lines: state.lines.filter((l) => l.linkId !== linkId) };
          }
          const idx = state.lines.findIndex((l) => l.linkId === linkId);
          if (idx < 0) {
            return state;
          }
          const applied = cappedLine(state.lines[idx], quantity);
          if (!applied) {
            return { lines: state.lines.filter((l) => l.linkId !== linkId) };
          }
          const next = [...state.lines];
          next[idx] = applied;
          return { lines: next };
        }),
      removeLine: (linkId) =>
        set((state) => ({
          lines: state.lines.filter((l) => l.linkId !== linkId),
        })),
      removeLines: (linkIds) =>
        set((state) => {
          const drop = new Set(linkIds);
          return { lines: state.lines.filter((l) => !drop.has(l.linkId)) };
        }),
      reconcileLines: () =>
        set((state) => {
          let changed = false;
          const lines = state.lines.map((line) => {
            const productId = resolveCartLineProductId(line);
            if (!productId || productId === line.productId) {
              return line;
            }
            changed = true;
            return { ...line, productId };
          });
          return changed ? { lines } : state;
        }),
      updateLineMeta: (linkId, meta) =>
        set((state) => {
          const idx = state.lines.findIndex((l) => l.linkId === linkId);
          if (idx < 0) {
            return state;
          }
          const merged = { ...state.lines[idx], ...meta };
          const applied = cappedLine(merged, merged.quantity);
          if (!applied) {
            return { lines: state.lines.filter((l) => l.linkId !== linkId) };
          }
          const next = [...state.lines];
          next[idx] = applied;
          return { lines: next };
        }),
      enrichLinesFromApi: async (linkIds) => {
        const unique = [...new Set(linkIds.filter(Boolean))];
        if (unique.length === 0) {
          return;
        }
        const resolved = await fetchResolvedCartLines(unique);
        if (resolved.length === 0) {
          return;
        }
        const byLink = new Map(resolved.map((r) => [r.link_id, r]));
        set((state) => {
          let changed = false;
          const lines = state.lines.flatMap((line) => {
            const row = byLink.get(line.linkId);
            if (!row) {
              return [line];
            }
            const merged: CartLine = {
              ...line,
              productId: row.product_id,
              imageUrl: row.image_url ?? line.imageUrl,
              stockQuantity: row.stock_quantity,
              isPreorder: row.in_transit || line.isPreorder,
            };
            const applied = cappedLine(merged, merged.quantity);
            if (!applied) {
              changed = true;
              return [];
            }
            if (
              applied.productId === line.productId &&
              applied.imageUrl === line.imageUrl &&
              applied.stockQuantity === line.stockQuantity &&
              applied.isPreorder === line.isPreorder &&
              applied.quantity === line.quantity
            ) {
              return [line];
            }
            changed = true;
            return [applied];
          });
          return changed ? { lines } : state;
        });
      },
      clear: () => set({ lines: [] }),
    }),
    {
      name: "sva-cart-v1",
      version: 4,
      migrate: (persisted) => {
        const state = persisted as CartState;
        if (!state?.lines?.length) {
          return state;
        }
        return {
          lines: state.lines.map((line) => {
            const pack =
              line.packQuantity >= 1 ? line.packQuantity : DEFAULT_PACK_QUANTITY;
            let quantity = line.quantity;
            if (quantity > 0 && quantity % pack !== 0) {
              quantity = Math.ceil(quantity / pack) * pack;
            }
            const normalized = { ...line, packQuantity: pack, quantity };
            const productId =
              resolveCartLineProductId(normalized) ?? line.productId;
            return {
              ...normalized,
              productId,
            };
          }),
        };
      },
    },
  ),
);