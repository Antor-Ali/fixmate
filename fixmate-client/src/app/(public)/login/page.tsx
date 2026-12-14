import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { Spinner } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your FixMate account to book repairs, manage services or track payments.",
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage your repairs, bookings and payments."
    >
      <Suspense
        fallback={
          <div className="flex justify-center py-10">
            <Spinner className="h-6 w-6" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
