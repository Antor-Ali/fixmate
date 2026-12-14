import type { Metadata } from "next";
import { AdminUsers } from "@/components/admin/admin-users";
import { RoleGate } from "@/components/auth/role-gate";

export const instant = false;

export const metadata: Metadata = {
  title: "Manage users",
  description: "View FixMate accounts and manage user roles.",
};

export default function AdminUsersPage() {
  return (
    <RoleGate roles={["admin"]}>
      <AdminUsers />
    </RoleGate>
  );
}
