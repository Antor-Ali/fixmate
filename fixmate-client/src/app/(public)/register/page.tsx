import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { Spinner } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create a FixMate customer or technician account to book repairs, list services and pay securely after completion.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your FixMate account"
      subtitle="Join as a customer to book repairs, or as a technician to offer your services."
    >
      <Suspense
        fallback={
          <div className="flex justify-center py-10">
            <Spinner className="h-6 w-6" />
          </div>
        }
      >
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
