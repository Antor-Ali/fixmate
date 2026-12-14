import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentCancelContent } from "@/components/payments/payment-cancel-content";
import { PageLoader } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "Payment cancelled",
  description: "Your FixMate checkout was cancelled. No charge was made.",
};

export default function PaymentCancelPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading checkout status…" />}>
      <PaymentCancelContent />
    </Suspense>
  );
}
