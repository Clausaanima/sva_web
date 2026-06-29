"use client";

import { useMemo, useState } from "react";

import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { Button } from "@/components/ui/button";
import { productCardMeta } from "@/lib/catalog/format";
import { emptyCatalogFilters } from "@/lib/catalog/filters";
import { useCatalogProducts } from "@/lib/catalog/queries";
import { useFittingRoomStore } from "@/stores/fitting-room";

export function FittingRoomPicker() {
  const [q, setQ] = useState("");
  const addFromProduct = useFittingRoomStore((s) => s.addFromProduct);
  const filters = useMemo(() => {
    const f = emptyCatalogFilters();
    f.q = q.trim() || null;
    return f;
  }, [q]);

  const { data, isLoading } = useCatalogProducts(filters, "in_stock", {
    page: 1,
    pageSize: 24,
  });

  return (
    <div className="space-y-3 rounded-xl border border-border p-3">
      <h2 className="text-sm font-medium">Добавить из каталога</h2>
      <input
        className="w-full min-h-10 rounded-xl border px-3 text-sm"
        placeholder="Название сорта…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {isLoading && (
        <p className="text-xs text-muted-foreground">Загрузка…</p>
      )}
      <ul className="max-h-64 space-y-2 overflow-y-auto">
        {(data?.items ?? []).map((p) => (
          <li
            key={p.id}
            className="flex gap-2 rounded-lg border border-border/60 p-2"
          >
            <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-md">
              <ProductPhoto src={p.image_url} alt={p.name} sizes="44px" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium leading-snug line-clamp-2">{p.name}</p>
              <p className="text-[10px] text-muted-foreground">{productCardMeta(p)}</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="shrink-0 self-center"
              onClick={() =>
                addFromProduct(
                  p,
                  p.available_growths?.[0] ? `L${p.available_growths[0]}` : null,
                  p.available_growths?.[0] ?? null,
                )
              }
            >
              +
            </Button>
          </li>
        ))}
      </ul>
      {!isLoading && (data?.items?.length ?? 0) === 0 && (
        <p className="text-xs text-muted-foreground">Ничего не найдено</p>
      )}
    </div>
  );
}
