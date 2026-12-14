import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentSuccessContent } from "@/components/payments/payment-success-content";
import { PageLoader } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "Payment successful",
  description: "Your FixMate repair payment was processed successfully.",
};

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PageLoader label="Confirming your payment…" />}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
