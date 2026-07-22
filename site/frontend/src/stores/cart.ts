import { create } from "zustand";
import { persist } from "zustand/middleware";

import { cartLineMatches } from "@/lib/cart/line-key";
import {
  applyResolvedCartLine,
  resolvedCartLineChanged,
} from "@/lib/cart/apply-resolved-cart-line";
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
  /** Подпись характеристики (ростовка/размер); для отображения и после enrich. */
  variantLabel?: string | null;
  imageUrl?: string | null;
  /** Актуальный остаток по link_id (склад или поставка в пути). */
  stockQuantity?: number;
  quantity: number;
  /** Стеблей в одной пачке (шаг +/−). */
  packQuantity: number;
  priceRub: number;
  isPreorder?: boolean;
  /** Поставка «в пути» для предзаказа. */
  transitId?: string;
  expectedArrivalDate?: string | null;
  /** Актуальная доступность предзаказа (POST /catalog/resolve-links). */
  inTransitAvailable?: boolean;
  /** Лимит предзаказа по поставке (из transit / resolve-links). */
  maxPreorderQuantity?: number | null;
};

type CartState = {
  lines: CartLine[];
  enrichError: string | null;
  addLine: (line: CartLine) => void;
  setLineQuantity: (
    linkId: string,
    quantity: number,
    transitId?: string | null,
  ) => void;
  removeLine: (linkId: string, transitId?: string | null) => void;
  removeLines: (
    targets: { linkId: string; transitId?: string | null }[],
  ) => void;
  reconcileLines: () => void;
  updateLineMeta: (
    linkId: string,
    meta: Partial<
      Pick<
        CartLine,
        | "productId"
        | "imageUrl"
        | "isPreorder"
        | "inTransitAvailable"
        | "stockQuantity"
        | "transitId"
        | "expectedArrivalDate"
        | "maxPreorderQuantity"
      >
    >,
    transitId?: string | null,
  ) => void;
  enrichLinesFromApi: (linkIds: string[]) => Promise<void>;
  clear: () => void;
};

function cappedLine(line: CartLine, quantity: number): CartLine | null {
  const packQuantity =
    line.packQuantity >= 1 ? line.packQuantity : DEFAULT_PACK_QUANTITY;
  const capped = clampCartLineQuantity(
    {
      packQuantity,
      stockQuantity: line.stockQuantity,
      isPreorder: line.isPreorder,
      maxPreorderQuantity: line.maxPreorderQuantity,
    },
    quantity,
  );
  if (capped < 1) {
    if (quantity >= 1) {
      return { ...line, packQuantity, quantity };
    }
    return null;
  }
  return { ...line, packQuantity, quantity: capped };
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      enrichError: null,
      addLine: (line) =>
        set((state) => {
          const idx = state.lines.findIndex((l) =>
            cartLineMatches(l, line.linkId, line.transitId),
          );
          if (idx >= 0) {
            const merged: CartLine = {
              ...state.lines[idx],
              quantity: state.lines[idx].quantity + line.quantity,
              packQuantity: line.packQuantity || state.lines[idx].packQuantity,
              productId: line.productId ?? state.lines[idx].productId,
              productName: line.productName || state.lines[idx].productName,
              variantLabel: line.variantLabel ?? state.lines[idx].variantLabel,
              imageUrl: line.imageUrl ?? state.lines[idx].imageUrl,
              stockQuantity: line.stockQuantity ?? state.lines[idx].stockQuantity,
              isPreorder: line.isPreorder ?? state.lines[idx].isPreorder,
              transitId: line.transitId ?? state.lines[idx].transitId,
              expectedArrivalDate:
                line.expectedArrivalDate ?? state.lines[idx].expectedArrivalDate,
            };
            const applied = cappedLine(merged, merged.quantity);
            if (!applied) {
              return {
                lines: state.lines.filter(
                  (l) => !cartLineMatches(l, line.linkId, line.transitId),
                ),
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
      setLineQuantity: (linkId, quantity, transitId) =>
        set((state) => {
          if (quantity < 1) {
            return {
              lines: state.lines.filter(
                (l) => !cartLineMatches(l, linkId, transitId),
              ),
            };
          }
          const idx = state.lines.findIndex((l) =>
            cartLineMatches(l, linkId, transitId),
          );
          if (idx < 0) {
            return state;
          }
          const applied = cappedLine(state.lines[idx], quantity);
          if (!applied) {
            return {
              lines: state.lines.filter(
                (l) => !cartLineMatches(l, linkId, transitId),
              ),
            };
          }
          const next = [...state.lines];
          next[idx] = applied;
          return { lines: next };
        }),
      removeLine: (linkId, transitId) =>
        set((state) => ({
          lines: state.lines.filter(
            (l) => !cartLineMatches(l, linkId, transitId),
          ),
        })),
      removeLines: (targets) =>
        set((state) => {
          const drop = new Set(
            targets.map((t) => `${t.linkId}:${t.transitId ?? ""}`),
          );
          return {
            lines: state.lines.filter(
              (l) => !drop.has(`${l.linkId}:${l.transitId ?? ""}`),
            ),
          };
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
      updateLineMeta: (linkId, meta, transitId) =>
        set((state) => {
          const idx = state.lines.findIndex((l) =>
            cartLineMatches(l, linkId, transitId),
          );
          if (idx < 0) {
            return state;
          }
          const merged = { ...state.lines[idx], ...meta };
          const applied = cappedLine(merged, merged.quantity);
          if (!applied) {
            return {
              lines: state.lines.filter(
                (l) => !cartLineMatches(l, linkId, transitId),
              ),
            };
          }
          const next = [...state.lines];
          next[idx] = applied;
          return { lines: next };
        }),
      enrichLinesFromApi: async (linkIds) => {
        const unique = [...new Set(linkIds.filter(Boolean))];
        if (unique.length === 0) {
          set({ enrichError: null });
          return;
        }
        try {
          const resolved = await fetchResolvedCartLines(unique);
          const byLink = new Map(resolved.map((r) => [r.link_id, r]));
          set((state) => {
            let changed = false;
            const lines = state.lines.flatMap((line) => {
              const row = byLink.get(line.linkId);
              if (!row) {
                return [line];
              }
              const merged = applyResolvedCartLine(line, row);
              const applied = cappedLine(merged as CartLine, merged.quantity);
              if (!applied) {
                changed = true;
                return [];
              }
              if (
                !resolvedCartLineChanged(line, applied) &&
                applied.quantity === line.quantity
              ) {
                return [line];
              }
              changed = true;
              return [applied];
            });
            return changed
              ? { lines, enrichError: null }
              : { enrichError: null };
          });
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : "Не удалось обновить корзину.";
          set({ enrichError: message });
        }
      },
      clear: () => set({ lines: [], enrichError: null }),
    }),
    {
      name: "sva-cart-v1",
      version: 6,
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
