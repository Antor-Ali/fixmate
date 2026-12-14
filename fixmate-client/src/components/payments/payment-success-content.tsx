"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, CreditCard, LayoutDashboard, Receipt } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-emerald-400/30 blur-2xl" aria-hidden="true" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50">
          <CheckCircle2 className="h-10 w-10" />
        </div>
      </div>

      <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
        Payment complete
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        Thank you — your payment was successful!
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
        Stripe has processed your payment. Confirmation is delivered to FixMate securely through a
        webhook, which marks your booking as paid and records the transaction in your payment
        history.
      </p>

      <div className="mt-8 w-full rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm shadow-slate-200/50">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <Receipt className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">What happens next?</h2>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-500">
              <li>• Your booking now shows as paid in My bookings.</li>
              <li>• The receipt appears in your payment history with the transaction ID.</li>
              <li>
                • If the status hasn&apos;t refreshed yet, wait a few seconds and reload your
                bookings — webhook processing can take a moment.
              </li>
            </ul>
            {sessionId ? (
              <p className="mt-3 break-all rounded-lg bg-slate-50 px-2.5 py-2 font-mono text-[11px] text-slate-500">
                Stripe session: {sessionId}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/dashboard/bookings" className={buttonClasses({ size: "lg" })}>
          <LayoutDashboard className="h-4 w-4" />
          View my bookings
        </Link>
        <Link
          href="/dashboard/payments"
          className={buttonClasses({ variant: "outline", size: "lg" })}
        >
          <CreditCard className="h-4 w-4" />
          Payment history
        </Link>
      </div>
    </div>
  );
}
