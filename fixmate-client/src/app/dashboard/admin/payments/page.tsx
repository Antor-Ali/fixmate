import type { Metadata } from "next";
import { AdminPayments } from "@/components/admin/admin-payments";
import { RoleGate } from "@/components/auth/role-gate";

export const instant = false;

export const metadata: Metadata = {
  title: "Payments & revenue",
  description: "Track Stripe transactions, platform revenue and payment statuses.",
};

export default function AdminPaymentsPage() {
  return (
    <RoleGate roles={["admin"]}>
      <AdminPayments />
    </RoleGate>
  );
}
