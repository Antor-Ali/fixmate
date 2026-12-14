"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Plus,
  Search,
  Wrench,
} from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badges";
import { useAuth } from "@/components/providers/auth-provider";
import { getErrorMessage } from "@/lib/api/client";
import { listMyBookings } from "@/lib/api/bookings";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { Booking } from "@/lib/types";

export function CustomerOverview() {
  const { user } = useAuth();
  const [recent, setRecent] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [requested, setRequested] = useState(0);
  const [active, setActive] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [recentResult, requestedResult, acceptedResult, inProgressResult, completedResult] =
        await Promise.all([
          listMyBookings({ page: 1, limit: 5 }),
          listMyBookings({ page: 1, limit: 1, status: "requested" }),
          listMyBookings({ page: 1, limit: 1, status: "accepted" }),
          listMyBookings({ page: 1, limit: 1, status: "in-progress" }),
          listMyBookings({ page: 1, limit: 1, status: "completed" }),
        ]);

      setRecent(recentResult.data);
      setTotal(recentResult.pagination.total);
      setRequested(requestedResult.pagination.total);
      setActive(acceptedResult.pagination.total + inProgressResult.pagination.total);
      setCompleted(completedResult.pagination.total);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load your dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const firstName = user?.name?.split(" ")[0] || "there";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer workspace"
        title={`Welcome back, ${firstName}`}
        description="Your repairs, status updates and payments at a glance. Book a verified technician whenever something needs fixing."
        action={
          <>
            <Link href="/dashboard/bookings" className={buttonClasses({ variant: "outline" })}>
              <CalendarCheck className="h-4 w-4" />
              My bookings
            </Link>
            <Link href="/services" className={buttonClasses()}>
              <Plus className="h-4 w-4" />
              Book a repair
            </Link>
          </>
        }
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total requests"
            value={total}
            icon={CalendarCheck}
            tone="teal"
            hint="Every repair you've requested"
          />
          <StatCard
            label="Awaiting acceptance"
            value={requested}
            icon={Clock}
            tone="amber"
            hint="Still open for the technician"
          />
          <StatCard
            label="Active repairs"
            value={active}
            icon={Wrench}
            tone="blue"
            hint="Accepted or in progress"
          />
          <StatCard
            label="Completed"
            value={completed}
            icon={CheckCircle2}
            tone="emerald"
            hint="Ready to pay or already paid"
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/services"
          className="card-hover group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <Search className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-slate-900 group-hover:text-teal-700">
              Browse services
            </span>
            <span className="text-xs text-slate-500">Find an approved technician</span>
          </span>
          <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
        </Link>
        <Link
          href="/dashboard/bookings"
          className="card-hover group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <CalendarCheck className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-slate-900 group-hover:text-teal-700">
              Track my repairs
            </span>
            <span className="text-xs text-slate-500">Cancel, follow status or pay</span>
          </span>
          <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
        </Link>
        <Link
          href="/dashboard/payments"
          className="card-hover group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CreditCard className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-slate-900 group-hover:text-teal-700">
              Payment history
            </span>
            <span className="text-xs text-slate-500">Receipts and transaction IDs</span>
          </span>
          <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Recent repair requests</h2>
            <p className="mt-0.5 text-xs text-slate-500">Your five most recent bookings.</p>
          </div>
          <Link
            href="/dashboard/bookings"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={CalendarCheck}
              title="No repair requests yet"
              description="Book your first approved service and it will appear here with live status updates."
              action={
                <Link href="/services" className={buttonClasses()}>
                  Browse services
                </Link>
              }
              className="border-0 py-8"
            />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((booking) => (
              <li key={booking._id} className="flex items-center gap-3 px-5 py-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <Wrench className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{booking.serviceTitle}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {booking.technicianName} · Preferred {formatDate(booking.preferredDate)} ·
                    requested {formatDateTime(booking.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <BookingStatusBadge status={booking.status} />
                  {booking.status === "completed" ? (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-700">
                        {formatCurrency(booking.finalAmount)}
                      </span>
                      <PaymentStatusBadge status={booking.paymentStatus} />
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm">
            <CreditCard className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-teal-900">Pay only when the job is done</h2>
            <p className="mt-1 text-xs leading-relaxed text-teal-800">
              When a technician marks your repair as completed, the final amount appears in My
              bookings. You&apos;ll pay through a secure Stripe checkout — FixMate never stores card
              details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
