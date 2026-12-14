import type { Metadata } from "next";
import { AdminBookings } from "@/components/admin/admin-bookings";
import { RoleGate } from "@/components/auth/role-gate";

export const instant = false;

export const metadata: Metadata = {
  title: "All bookings",
  description: "Monitor every repair request, technician assignment and payment state.",
};

export default function AdminBookingsPage() {
  return (
    <RoleGate roles={["admin"]}>
      <AdminBookings />
    </RoleGate>
  );
}
