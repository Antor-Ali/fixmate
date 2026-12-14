import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/role-gate";
import { TechnicianServices } from "@/components/services/technician-services";

export const instant = false;

export const metadata: Metadata = {
  title: "My services",
  description: "Create and manage the repair services you offer on FixMate.",
};

export default function TechnicianServicesPage() {
  return (
    <RoleGate roles={["technician"]}>
      <TechnicianServices />
    </RoleGate>
  );
}
