"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  CreditCard,
  Gauge,
  Package,
  RefreshCw,
  ShieldCheck,
  UserRound,
  Users,
  Wrench,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { ApprovalStatusBadge } from "@/components/ui/status-badges";
import { Avatar } from "@/components/ui/avatar";
import { ServiceImage } from "@/components/services/service-image";
import { getErrorMessage } from "@/lib/api/client";
import {
  getAdminStats,
  listAllPayments,
  listAllServices,
} from "@/lib/api/admin";
import { updateServiceApproval } from "@/lib/api/services";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { DashboardStats, Payment, Service } from "@/lib/types";
import { cn } from "@/lib/utils";

const shortcuts = [
  {
    href: "/dashboard/admin/users",
    title: "Manage users",
    description: "View accounts and update roles.",
    icon: Users,
    tone: "bg-teal-50 text-teal-600",
  },
  {
    href: "/dashboard/admin/services",
    title: "Review services",
    description: "Approve or reject technician listings.",
    icon: Wrench,
    tone: "bg-amber-50 text-amber-600",
  },
  {
    href: "/dashboard/admin/bookings",
    title: "All bookings",
    description: "Monitor every repair request on the platform.",
    icon: CalendarCheck,
    tone: "bg-sky-50 text-sky-600",
  },
  {
    href: "/dashboard/admin/payments",
    title: "Payments",
    description: "Track transactions and platform revenue.",
    icon: CreditCard,
    tone: "bg-emerald-50 text-emerald-600",
  },
];

export function AdminOverview() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pendingServices, setPendingServices] = useState<Service[]>([]);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsResult, servicesResult, paymentsResult] = await Promise.all([
        getAdminStats(),
        listAllServices({ approvalStatus: "pending", limit: 5, sort: "newest" }),
        listAllPayments({ limit: 5 }),
      ]);
      setStats(statsResult);
      setPendingServices(servicesResult.data);
      setRecentPayments(paymentsResult.data);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load the admin dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleApproval = async (service: Service, approvalStatus: "approved" | "rejected") => {
    setBusyId(service._id);
    try {
      await updateServiceApproval(service._id, approvalStatus);
      toast.success(
        approvalStatus === "approved"
          ? `"${service.title}" is now live.`
          : `"${service.title}" was rejected.`,
      );
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update this service."));
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Admin workspace" title="Admin dashboard" />
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin workspace"
        title="Admin dashboard"
        description="Monitor platform activity, approve new services and keep an eye on users, bookings and revenue."
        action={
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh
          </button>
        }
      />

      <div className="relative overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-xl shadow-slate-900/10 sm:p-7">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-teal-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-bold text-teal-200">
              <Gauge className="h-3.5 w-3.5" />
              Platform revenue
            </div>
            <p className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
              {formatCurrency(stats.totalPaidRevenue, stats.currency)}
            </p>
            <p className="mt-2 text-sm text-slate-300">
              Total from succeeded payments · {stats.completedBookings} completed repair
              {stats.completedBookings === 1 ? "" : "s"} out of {stats.totalBookings} booking
              {stats.totalBookings === 1 ? "" : "s"}
            </p>
          </div>
          <Link href="/dashboard/admin/payments" className={buttonClasses({ size: "md" })}>
            View payments
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total users"
          value={stats.totalUsers}
          icon={Users}
          tone="teal"
          hint={`${stats.totalAdmins} admin${stats.totalAdmins === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Technicians"
          value={stats.totalTechnicians}
          icon={Wrench}
          tone="blue"
          hint="Accounts offering services"
        />
        <StatCard
          label="Customers"
          value={stats.totalCustomers}
          icon={UserRound}
          tone="emerald"
          hint="Accounts booking repairs"
        />
        <StatCard
          label="Admins"
          value={stats.totalAdmins}
          icon={ShieldCheck}
          tone="violet"
          hint="Accounts with management access"
        />
        <StatCard
          label="Total services"
          value={stats.totalServices}
          icon={Package}
          tone="teal"
          hint="Across all approval states"
        />
        <StatCard
          label="Pending approval"
          value={stats.pendingServices}
          icon={Clock}
          tone="amber"
          hint="Services waiting for review"
        />
        <StatCard
          label="Total bookings"
          value={stats.totalBookings}
          icon={CalendarCheck}
          tone="blue"
          hint="All repair requests"
        />
        <StatCard
          label="Completed bookings"
          value={stats.completedBookings}
          icon={CheckCircle2}
          tone="emerald"
          hint="Repairs marked as completed"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {shortcuts.map((shortcut) => {
          const Icon = shortcut.icon;
          return (
            <Link
              key={shortcut.href}
              href={shortcut.href}
              className="card-hover group flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50"
            >
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", shortcut.tone)}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-slate-900 group-hover:text-teal-700">
                  {shortcut.title}
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                  {shortcut.description}
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Services awaiting review</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Approve listings to publish them, or reject ones that don&apos;t meet the guidelines.
              </p>
            </div>
            <Link
              href="/dashboard/admin/services"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {pendingServices.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={CheckCircle2}
                title="All caught up"
                description="There are no services waiting for approval right now."
                className="border-0 py-8"
              />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {pendingServices.map((service) => {
                const busy = busyId === service._id;
                return (
                  <li key={service._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
                    <ServiceImage
                      src={service.image}
                      alt={service.title}
                      className="h-20 w-full shrink-0 rounded-xl sm:w-28"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="teal">{service.category}</Badge>
                        <ApprovalStatusBadge status={service.approvalStatus} />
                      </div>
                      <h3 className="mt-1.5 truncate text-sm font-bold text-slate-900">
                        {service.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatCurrency(service.price)} · by {service.technicianName} ·{" "}
                        {formatDate(service.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleApproval(service, "rejected")}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                      <Button
                        variant="success"
                        size="sm"
                        loading={busy}
                        onClick={() => void handleApproval(service, "approved")}
                      >
                        {!busy ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                        Approve
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Recent payments</h2>
              <p className="mt-0.5 text-xs text-slate-500">Latest Stripe transactions.</p>
            </div>
            <Link
              href="/dashboard/admin/payments"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentPayments.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={CircleDollarSign}
                title="No payments yet"
                description="Payments will show up here once customers start paying for completed repairs."
                className="border-0 py-8"
              />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentPayments.map((payment) => (
                <li key={payment._id} className="flex items-center gap-3 px-5 py-3.5">
                  <Avatar name={payment.customerEmail} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {payment.customerEmail}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDateTime(payment.createdAt)} · {payment.paymentMethod || "card"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-extrabold text-slate-900">
                      {formatCurrency(payment.amount, payment.currency)}
                    </p>
                    <p className="text-[11px] font-semibold capitalize text-emerald-600">
                      {payment.status}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
