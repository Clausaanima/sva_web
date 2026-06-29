"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { buildHarmonyNotes } from "@/lib/fitting-room/harmony";
import type { FittingRoomItem } from "@/lib/fitting-room/types";
import { cn } from "@/lib/utils";

type Props = {
  items: FittingRoomItem[];
  onRemove: (id: string) => void;
  onScale: (id: string, scale: number) => void;
  onLayer: (id: string, direction: "up" | "down") => void;
};

export function FittingRoomSidebar({
  items,
  onRemove,
  onScale,
  onLayer,
}: Props) {
  const notes = buildHarmonyNotes(items);
  const sorted = [...items].sort((a, b) => b.zIndex - a.zIndex);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border p-3 space-y-2">
        <h2 className="text-sm font-medium">На столе ({items.length})</h2>
        {sorted.length === 0 ? (
          <p className="text-xs text-muted-foreground">Пока пусто</p>
        ) : (
          <ul className="space-y-3">
            {sorted.map((item) => (
              <li key={item.id} className="space-y-1.5 border-b border-border/50 pb-3 last:border-0 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium leading-snug">{item.productName}</p>
                    {item.colorName && (
                      <p className="text-[10px] text-muted-foreground">
                        {item.colorName}
                        {item.variantLabel ? ` · ${item.variantLabel}` : ""}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="text-xs text-muted-foreground underline shrink-0"
                    onClick={() => onRemove(item.id)}
                  >
                    убрать
                  </button>
                </div>
                <label className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  Масштаб
                  <input
                    type="range"
                    min={60}
                    max={140}
                    value={Math.round(item.scale * 100)}
                    onChange={(e) => onScale(item.id, Number(e.target.value) / 100)}
                    className="flex-1"
                  />
                </label>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-[10px]"
                    onClick={() => onLayer(item.id, "up")}
                  >
                    Выше
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-[10px]"
                    onClick={() => onLayer(item.id, "down")}
                  >
                    Ниже
                  </Button>
                  <Link
                    href={`/catalog/${item.productId}?scope=in_stock`}
                    className="ml-auto text-[10px] underline text-muted-foreground self-center"
                  >
                    В карточку
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-border p-3 space-y-2">
        <h2 className="text-sm font-medium">Подсказки по сочетанию</h2>
        <ul className="space-y-1.5">
          {notes.map((n, i) => (
            <li
              key={i}
              className={cn(
                "text-xs leading-relaxed",
                n.level === "warn" && "text-amber-800 dark:text-amber-300",
                n.level === "ok" && "text-foreground",
                n.level === "info" && "text-muted-foreground",
              )}
            >
              {n.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
