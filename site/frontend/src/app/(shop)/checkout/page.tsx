import { Suspense } from "react";

import { CheckoutView } from "@/components/features/checkout/checkout-view";
import { LoadingState } from "@/components/feedback/loading-state";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <LoadingState
          title="Готовим оформление"
          context="checkout"
          className="max-w-none border-0 bg-transparent py-12"
        />
      }
    >
      <CheckoutView />
    </Suspense>
  );
}
