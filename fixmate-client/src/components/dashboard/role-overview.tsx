"use client";

import { AdminOverview } from "@/components/admin/admin-overview";
import { CustomerOverview } from "@/components/dashboard/customer-overview";
import { TechnicianOverview } from "@/components/dashboard/technician-overview";
import { useAuth } from "@/components/providers/auth-provider";

export function RoleOverview() {
  const { user } = useAuth();

  if (!user) return null;

  if (user.role === "admin") return <AdminOverview />;
  if (user.role === "technician") return <TechnicianOverview />;
  return <CustomerOverview />;
}
