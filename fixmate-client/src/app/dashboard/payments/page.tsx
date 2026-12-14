import type { Metadata } from "next";
import { MyPayments } from "@/components/payments/my-payments";

export const instant = false;

export const metadata: Metadata = {
  title: "Payments",
  description: "View payment history and Stripe transaction references for FixMate repairs.",
};

export default function PaymentsPage() {
  return <MyPayments />;
}
