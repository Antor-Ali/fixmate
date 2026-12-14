import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/role-gate";
import { TechnicianRequests } from "@/components/bookings/technician-requests";

export const instant = false;

export const metadata: Metadata = {
  title: "Repair requests",
  description: "Review incoming FixMate repair requests, accept jobs and update their progress.",
};

export default function TechnicianRequestsPage() {
  return (
    <RoleGate roles={["technician"]}>
      <TechnicianRequests />
    </RoleGate>
  );
}
