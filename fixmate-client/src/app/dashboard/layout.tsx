import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FullScreenLoader } from "@/components/ui/feedback";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<FullScreenLoader label="Loading your workspace…" />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
