import type { Metadata } from "next";
import { AdminOverview } from "@/components/admin/admin-overview";
import { RoleGate } from "@/components/auth/role-gate";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin dashboard",
  description: "Platform statistics, pending service approvals and recent activity.",
};

export default function AdminDashboardPage() {
  return (
    <RoleGate roles={["admin"]}>
      <AdminOverview />
    </RoleGate>
  );
}
