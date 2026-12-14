"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { FullScreenLoader } from "@/components/ui/feedback";
import { useAuth } from "@/components/providers/auth-provider";
import type { Role } from "@/lib/types";

/**
 * Client-side route guard. The API is still the source of truth: every request
 * is authorized again on the server, so hiding UI is only a UX convenience.
 */
export function RoleGate({
  roles,
  children,
}: {
  roles?: Role[];
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    }
  }, [loading, user, pathname, router]);

  if (loading) return <FullScreenLoader label="Checking your session…" />;
  if (!user) return <FullScreenLoader label="Redirecting to sign in…" />;

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Access restricted</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            This page is only available to{" "}
            {roles.map((role) => role.charAt(0).toUpperCase() + role.slice(1)).join(" or ")} accounts.
            You are signed in as a {user.role}.
          </p>
          <Link href="/dashboard" className={buttonClasses({ className: "mt-5 w-full" })}>
            Go to my dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
