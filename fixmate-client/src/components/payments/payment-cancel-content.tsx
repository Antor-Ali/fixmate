"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CalendarCheck, CreditCard, XCircle } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export function PaymentCancelContent() {
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("booking_id");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-amber-400/30 blur-2xl" aria-hidden="true" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 text-amber-600 ring-8 ring-amber-50">
          <XCircle className="h-10 w-10" />
        </div>
      </div>

      <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-amber-600">
        Checkout cancelled
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        Your payment was cancelled
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
        No charge was made and your card details were not saved. Your repair is still marked as
        completed — you can return to your bookings and pay whenever you&apos;re ready.
      </p>

      <div className="mt-8 w-full rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm shadow-slate-200/50">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <CreditCard className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">Still need to pay?</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Open <span className="font-semibold text-slate-700">My bookings</span>, find the
              completed repair and select <span className="font-semibold text-slate-700">Pay now</span>{" "}
              to start a fresh secure Stripe checkout.
            </p>
            {bookingId ? (
              <p className="mt-3 break-all rounded-lg bg-slate-50 px-2.5 py-2 font-mono text-[11px] text-slate-500">
                Booking reference: {bookingId}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/dashboard/bookings" className={buttonClasses({ size: "lg" })}>
          <CalendarCheck className="h-4 w-4" />
          Back to my bookings
        </Link>
        <Link href="/services" className={buttonClasses({ variant: "outline", size: "lg" })}>
          <ArrowLeft className="h-4 w-4" />
          Browse services
        </Link>
      </div>
    </div>
  );
}
