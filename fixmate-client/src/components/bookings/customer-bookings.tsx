"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CalendarCheck,
  CalendarDays,
  CreditCard,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  UserRound,
  XCircle,
} from "lucide-react";
import { BookingTimeline } from "@/components/bookings/booking-timeline";
import { ServiceImage } from "@/components/services/service-image";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { ConfirmDialog } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badges";
import { getErrorMessage } from "@/lib/api/client";
import { cancelBooking, listMyBookings } from "@/lib/api/bookings";
import { createCheckoutSession } from "@/lib/api/payments";
import { BOOKING_STATUS_OPTIONS, DASHBOARD_PAGE_SIZE } from "@/lib/constants";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { Booking, BookingStatus, Pagination as PaginationMeta } from "@/lib/types";
import { cn } from "@/lib/utils";

type StatusFilter = BookingStatus | "";

const tabs: { value: StatusFilter; label: string }[] = [
  { value: "", label: "All" },
  ...BOOKING_STATUS_OPTIONS.map((option) => ({ value: option.value as StatusFilter, label: option.label })),
];

function BookingCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
      <div className="flex gap-4">
        <Skeleton className="h-24 w-32 shrink-0" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      </div>
    </div>
  );
}

export function CustomerBookings() {
  const [status, setStatus] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listMyBookings({
        page,
        limit: DASHBOARD_PAGE_SIZE,
        status: status || undefined,
      });
      setBookings(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load your bookings."));
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleTabChange = (next: StatusFilter) => {
    setStatus(next);
    setPage(1);
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelLoading(true);
    try {
      await cancelBooking(cancelTarget._id);
      toast.success("Repair request cancelled.");
      setCancelTarget(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to cancel this request."));
    } finally {
      setCancelLoading(false);
    }
  };

  const handlePay = async (booking: Booking) => {
    setPayingId(booking._id);
    try {
      const session = await createCheckoutSession(booking._id);
      if (session.url) {
        toast.loading("Redirecting to secure Stripe checkout…", { id: "checkout" });
        window.location.assign(session.url);
      } else {
        toast.error("Stripe did not return a checkout URL. Please try again.");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to start checkout. Please try again."));
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer workspace"
        title="My repair requests"
        description="Track every request from submission to completion, cancel while it is still pending, and pay once the repair is done."
        action={
          <Link href="/services" className={buttonClasses({ size: "md" })}>
            <Plus className="h-4 w-4" />
            Book a new repair
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = status === tab.value;
          return (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => handleTabChange(tab.value)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold transition",
                active
                  ? "bg-slate-900 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
              )}
              aria-pressed={active}
            >
              {tab.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => void load()}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <BookingCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={status ? `No ${status.replace("-", " ")} requests` : "No repair requests yet"}
          description={
            status
              ? "Try a different status filter to see your other repair requests."
              : "When you book an approved service, your request will appear here so you can track its progress and pay after completion."
          }
          action={
            status ? (
              <Button variant="outline" onClick={() => handleTabChange("")}>
                View all requests
              </Button>
            ) : (
              <Link href="/services" className={buttonClasses()}>
                Browse services
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {bookings.map((booking) => {
              const canCancel = booking.status === "requested";
              const canPay = booking.status === "completed" && booking.paymentStatus === "unpaid";
              const paid = booking.paymentStatus === "paid";

              return (
                <article
                  key={booking._id}
                  className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50"
                >
                  <div className="flex flex-col gap-4 p-5 sm:flex-row">
                    <ServiceImage
                      src={booking.serviceImage}
                      alt={booking.serviceTitle}
                      className="h-28 w-full shrink-0 rounded-xl sm:w-40"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="text-base font-extrabold leading-snug text-slate-900">
                            {booking.serviceTitle}
                          </h2>
                          <p className="mt-1 text-xs text-slate-500">
                            Requested {formatDateTime(booking.createdAt)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <BookingStatusBadge status={booking.status} />
                          <PaymentStatusBadge status={booking.paymentStatus} />
                        </div>
                      </div>

                      <div className="mt-4 grid gap-x-6 gap-y-2 text-xs text-slate-600 sm:grid-cols-2">
                        <p className="flex items-start gap-2">
                          <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>
                            <span className="text-slate-400">Technician: </span>
                            <span className="font-semibold text-slate-800">
                              {booking.technicianName}
                            </span>
                          </span>
                        </p>
                        <p className="flex items-start gap-2">
                          <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>
                            <span className="text-slate-400">Preferred date: </span>
                            <span className="font-semibold text-slate-800">
                              {formatDate(booking.preferredDate)}
                            </span>
                          </span>
                        </p>
                        <p className="flex items-start gap-2">
                          <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>
                            <span className="text-slate-400">Phone: </span>
                            <span className="font-semibold text-slate-800">{booking.phone}</span>
                          </span>
                        </p>
                        <p className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="min-w-0 break-words">
                            <span className="text-slate-400">Address: </span>
                            <span className="font-semibold text-slate-800">{booking.address}</span>
                          </span>
                        </p>
                      </div>

                      <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
                        <span className="font-bold text-slate-500">Problem: </span>
                        <span className="whitespace-pre-line">{booking.problemDescription}</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4">
                    <BookingTimeline status={booking.status} />

                    <div className="mt-4 flex flex-col gap-3 border-t border-slate-200/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-sm">
                        {booking.status === "completed" ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                              Final amount
                            </span>
                            <span className="text-lg font-extrabold text-slate-900">
                              {formatCurrency(booking.finalAmount)}
                            </span>
                            {paid ? (
                              <Badge tone="emerald">Paid — thank you!</Badge>
                            ) : (
                              <Badge tone="amber">Payment due</Badge>
                            )}
                          </div>
                        ) : booking.status === "requested" ? (
                          <p className="text-xs text-slate-500">
                            Waiting for the technician to accept your request. You can cancel free
                            of charge while it is pending.
                          </p>
                        ) : booking.status === "accepted" || booking.status === "in-progress" ? (
                          <p className="text-xs text-slate-500">
                            Payment becomes available once the technician completes the repair and
                            sets the final amount.
                          </p>
                        ) : booking.status === "rejected" ? (
                          <p className="text-xs text-slate-500">
                            This request was declined. Feel free to browse other approved services.
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500">This request was cancelled.</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {canCancel ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCancelTarget(booking)}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel request
                          </Button>
                        ) : null}
                        {canPay ? (
                          <Button
                            size="sm"
                            loading={payingId === booking._id}
                            onClick={() => void handlePay(booking)}
                          >
                            {payingId === booking._id ? null : <CreditCard className="h-3.5 w-3.5" />}
                            {payingId === booking._id
                              ? "Opening checkout…"
                              : `Pay ${formatCurrency(booking.finalAmount)}`}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination page={pagination?.page || page} totalPages={pagination?.totalPages || 0} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this repair request?"
        description={
          cancelTarget
            ? `Your request for "${cancelTarget.serviceTitle}" will be cancelled. This cannot be undone.`
            : undefined
        }
        confirmLabel="Yes, cancel request"
        cancelLabel="Keep request"
        tone="danger"
        loading={cancelLoading}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => void handleCancel()}
      />
    </div>
  );
}
