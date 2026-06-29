import { CartLayoutShell } from "@/components/features/cart/cart-layout-shell";

export default function CartLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <CartLayoutShell>{children}</CartLayoutShell>;
}
