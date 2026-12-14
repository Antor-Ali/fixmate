import type { Metadata } from "next";
import { AdminServices } from "@/components/admin/admin-services";
import { RoleGate } from "@/components/auth/role-gate";

export const instant = false;

export const metadata: Metadata = {
  title: "Service approvals",
  description: "Approve or reject technician services submitted to FixMate.",
};

export default function AdminServicesPage() {
  return (
    <RoleGate roles={["admin"]}>
      <AdminServices />
    </RoleGate>
  );
}
