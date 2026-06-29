import "./page.css";

import { FittingRoomView } from "@/components/features/fitting-room/fitting-room-view";

export const metadata = {
  title: "Цветочная примерочная | SVA Flora",
  description:
    "Сравните срезки по цвету и масштабу перед заказом — виртуальный стол флориста.",
};

export default function FittingRoomPage() {
  return <FittingRoomView />;
}
