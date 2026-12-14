import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/role-gate";
import { CustomerBookings } from "@/components/bookings/customer-bookings";

export const instant = false;

export const metadata: Metadata = {
  title: "My repair requests",
  description: "Track your FixMate repair requests, cancel pending bookings and pay after completion.",
};

export default function CustomerBookingsPage() {
  return (
    <RoleGate roles={["customer"]}>
      <CustomerBookings />
    </RoleGate>
  );
}
