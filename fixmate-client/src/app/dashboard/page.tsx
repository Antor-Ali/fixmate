import type { Metadata } from "next";
import { RoleOverview } from "@/components/dashboard/role-overview";

// The dashboard renders per-session data in the browser, so instant-navigation
// validation cannot be satisfied by a static shell.
export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your FixMate workspace for repairs, requests and payments.",
};

export default function DashboardPage() {
  return <RoleOverview />;
}
