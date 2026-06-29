"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { useCartHydrated } from "@/lib/cart/use-cart-hydration";
import { useCartStore } from "@/stores/cart";
import { useFittingRoomStore } from "@/stores/fitting-room";

import { FittingRoomAiPanel } from "./fitting-room-ai-panel";
import { FittingRoomPicker } from "./fitting-room-picker";
import { FittingRoomSidebar } from "./fitting-room-sidebar";
import { FittingRoomStage } from "./fitting-room-stage";

export function FittingRoomView() {
  const items = useFittingRoomStore((s) => s.items);
  const clear = useFittingRoomStore((s) => s.clear);
  const remove = useFittingRoomStore((s) => s.remove);
  const setScale = useFittingRoomStore((s) => s.setScale);
  const moveLayer = useFittingRoomStore((s) => s.moveLayer);
  const addFromCart = useFittingRoomStore((s) => s.addFromCartLines);

  const cartHydrated = useCartHydrated();
  const cartLines = useCartStore((s) => s.lines);

  return (
    <div className="px-3 py-4 md:px-4 max-w-6xl mx-auto space-y-4">
      <header className="space-y-2">
        <h1
          className="text-2xl font-normal sm:text-3xl"
          style={{ fontFamily: "var(--font-accent)" }}
        >
          Цветочная примерочная
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          Соберите срезки на виртуальном столе: сравните гамму, высоту и то, как фото
          смотрятся рядом. Масштаб по ростовке — ориентир; точный подбор — с менеджером.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!cartHydrated || cartLines.length === 0}
            onClick={() => addFromCart(cartLines)}
          >
            Из корзины ({cartLines.length})
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={items.length === 0}
            onClick={clear}
          >
            Очистить стол
          </Button>
          <Link href="/catalog" className="text-sm underline text-muted-foreground self-center">
            В каталог
          </Link>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]">
        <div className="space-y-4">
          <FittingRoomAiPanel items={items} />
          <FittingRoomStage items={items} />
          <div className="lg:hidden">
            <FittingRoomSidebar
              items={items}
              onRemove={remove}
              onScale={setScale}
              onLayer={moveLayer}
            />
          </div>
        </div>
        <aside className="hidden lg:block space-y-4">
          <FittingRoomPicker />
          <FittingRoomSidebar
            items={items}
            onRemove={remove}
            onScale={setScale}
            onLayer={moveLayer}
          />
        </aside>
      </div>

      <div className="lg:hidden">
        <FittingRoomPicker />
      </div>
    </div>
  );
}
