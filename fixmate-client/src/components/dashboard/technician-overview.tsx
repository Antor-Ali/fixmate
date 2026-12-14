"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  ClipboardList,
  Clock,
  CreditCard,
  Package,
  Plus,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { BookingStatusBadge } from "@/components/ui/status-badges";
import { useAuth } from "@/components/providers/auth-provider";
import { getErrorMessage } from "@/lib/api/client";
import { listTechnicianRequests } from "@/lib/api/bookings";
import { listMyServices } from "@/lib/api/services";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Booking } from "@/lib/types";

export function TechnicianOverview() {
  const { user } = useAuth();
  const [recent, setRecent] = useState<Booking[]>([]);
  const [requestedCount, setRequestedCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [serviceCount, setServiceCount] = useState(0);
  const [pendingServices, setPendingServices] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        recentResult,
        requestedResult,
        acceptedResult,
        inProgressResult,
        completedResult,
        servicesResult,
        pendingServicesResult,
      ] = await Promise.all([
        listTechnicianRequests({ page: 1, limit: 5 }),
        listTechnicianRequests({ page: 1, limit: 1, status: "requested" }),
        listTechnicianRequests({ page: 1, limit: 1, status: "accepted" }),
        listTechnicianRequests({ page: 1, limit: 1, status: "in-progress" }),
        listTechnicianRequests({ page: 1, limit: 1, status: "completed" }),
        listMyServices({ page: 1, limit: 1 }),
        listMyServices({ page: 1, limit: 1, approvalStatus: "pending" }),
      ]);

      setRecent(recentResult.data);
      setRequestedCount(requestedResult.pagination.total);
      setActiveCount(acceptedResult.pagination.total + inProgressResult.pagination.total);
      setCompletedCount(completedResult.pagination.total);
      setServiceCount(servicesResult.pagination.total);
      setPendingServices(pendingServicesResult.pagination.total);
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
        eyebrow="Technician workspace"
        title={`Welcome back, ${firstName}`}
        description="Your incoming repair requests, active jobs and service listings at a glance."
        action={
          <>
            <Link href="/dashboard/requests" className={buttonClasses({ variant: "outline" })}>
              <ClipboardList className="h-4 w-4" />
              View requests
            </Link>
            <Link href="/dashboard/services" className={buttonClasses()}>
              <Plus className="h-4 w-4" />
              Add service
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
            label="New requests"
            value={requestedCount}
            icon={Clock}
            tone="amber"
            hint="Waiting for your response"
          />
          <StatCard
            label="Active jobs"
            value={activeCount}
            icon={Wrench}
            tone="blue"
            hint="Accepted or in progress"
          />
          <StatCard
            label="Completed jobs"
            value={completedCount}
            icon={ClipboardList}
            tone="emerald"
            hint="Repairs you've finished"
          />
          <StatCard
            label="My services"
            value={serviceCount}
            icon={Package}
            tone="teal"
            hint={`${pendingServices} awaiting admin review`}
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/dashboard/requests"
          className="card-hover group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <ClipboardList className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-slate-900 group-hover:text-teal-700">
              Manage requests
            </span>
            <span className="text-xs text-slate-500">Accept, reject or update status</span>
          </span>
          <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
        </Link>
        <Link
          href="/dashboard/services"
          className="card-hover group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <Package className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-slate-900 group-hover:text-teal-700">
              Manage services
            </span>
            <span className="text-xs text-slate-500">Create, edit and track approval</span>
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
              Payments received
            </span>
            <span className="text-xs text-slate-500">Customer transactions via Stripe</span>
          </span>
          <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Latest repair requests</h2>
            <p className="mt-0.5 text-xs text-slate-500">Your five most recent incoming requests.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <Link
              href="/dashboard/requests"
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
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
              icon={ClipboardList}
              title="No requests yet"
              description="When customers book one of your approved services, their requests will show up here."
              action={
                <Link href="/dashboard/services" className={buttonClasses({ variant: "outline" })}>
                  Manage my services
                </Link>
              }
              className="border-0 py-8"
            />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((booking) => (
              <li key={booking._id} className="flex items-center gap-3 px-5 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {booking.serviceTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {booking.customerName} · {booking.phone} · Preferred{" "}
                    {formatDate(booking.preferredDate)} · {formatDateTime(booking.createdAt)}
                  </p>
                </div>
                <BookingStatusBadge status={booking.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-amber-900">Keep your listings current</h2>
            <p className="mt-1 text-xs leading-relaxed text-amber-800">
              Editing a service automatically sends it back for admin review, so changes never go
              live without approval. Finish or cancel active bookings before deleting a service.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
