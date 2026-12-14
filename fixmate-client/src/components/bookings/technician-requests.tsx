"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Mail,
  MapPin,
  Phone,
  Play,
  RefreshCw,
  UserRound,
  XCircle,
} from "lucide-react";
import { BookingTimeline } from "@/components/bookings/booking-timeline";
import { ServiceImage } from "@/components/services/service-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badges";
import { getErrorMessage } from "@/lib/api/client";
import { listTechnicianRequests, updateBookingStatus } from "@/lib/api/bookings";
import { BOOKING_STATUS_OPTIONS, DASHBOARD_PAGE_SIZE } from "@/lib/constants";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { Booking, BookingStatus, Pagination as PaginationMeta } from "@/lib/types";
import { cn } from "@/lib/utils";

type StatusFilter = BookingStatus | "";

const tabs: { value: StatusFilter; label: string }[] = [
  { value: "", label: "All" },
  ...BOOKING_STATUS_OPTIONS.map((option) => ({
    value: option.value as StatusFilter,
    label: option.label,
  })),
];

function validateAmount(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return "Enter the final amount";
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return "Enter a valid amount";
  if (value <= 0) return "Amount must be greater than zero";
  if (value > 100000) return "Amount is too large (maximum 100000)";
  if (Math.abs(value * 100 - Math.round(value * 100)) > 1e-6) {
    return "Amount can have at most 2 decimal places";
  }
  return null;
}

function CompleteJobModal({
  booking,
  loading,
  onCancel,
  onConfirm,
}: {
  booking: Booking | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: (finalAmount: number) => void;
}) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAmount("");
    setError(null);
  }, [booking?._id]);

  const handleSubmit = () => {
    const validationError = validateAmount(amount);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    onConfirm(Number(amount.trim()));
  };

  return (
    <Modal
      open={Boolean(booking)}
      onClose={loading ? () => undefined : onCancel}
      title="Complete repair & set final amount"
      description={
        booking
          ? `Confirm the work for "${booking.serviceTitle}" is finished. The customer will be asked to pay this amount.`
          : undefined
      }
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            Not yet
          </Button>
          <Button variant="success" onClick={handleSubmit} loading={loading}>
            {loading ? "Completing…" : "Mark as completed"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
          <p>
            <span className="font-bold text-slate-800">Customer:</span> {booking?.customerName}
          </p>
          <p className="mt-0.5">
            <span className="font-bold text-slate-800">Problem:</span>{" "}
            {booking?.problemDescription}
          </p>
        </div>

        <Field
          label="Final amount"
          htmlFor="finalAmount"
          error={error || undefined}
          required
          hint="Enter the total charge for the completed repair. This cannot be changed later."
        >
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
              $
            </span>
            <Input
              id="finalAmount"
              type="number"
              inputMode="decimal"
              min="0.01"
              max="100000"
              step="0.01"
              placeholder="0.00"
              className="pl-8"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              aria-invalid={Boolean(error)}
              autoFocus
            />
          </div>
        </Field>
      </div>
    </Modal>
  );
}

function RequestSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
      <div className="flex gap-4">
        <Skeleton className="h-24 w-32 shrink-0" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-full" />
        </div>
      </div>
    </div>
  );
}

export function TechnicianRequests() {
  const [status, setStatus] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
  const [rejectLoading, setRejectLoading] = useState(false);
  const [completeTarget, setCompleteTarget] = useState<Booking | null>(null);
  const [completeLoading, setCompleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listTechnicianRequests({
        page,
        limit: DASHBOARD_PAGE_SIZE,
        status: status || undefined,
      });
      setBookings(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load repair requests."));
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

  const simpleTransition = async (
    booking: Booking,
    nextStatus: "accepted" | "in-progress",
  ) => {
    setBusyId(booking._id);
    try {
      await updateBookingStatus(booking._id, { status: nextStatus });
      toast.success(
        nextStatus === "accepted" ? "Request accepted." : "Repair marked as in progress.",
      );
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update this request."));
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    setRejectLoading(true);
    setBusyId(rejectTarget._id);
    try {
      await updateBookingStatus(rejectTarget._id, { status: "rejected" });
      toast.success("Request rejected.");
      setRejectTarget(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to reject this request."));
    } finally {
      setRejectLoading(false);
      setBusyId(null);
    }
  };

  const handleComplete = async (finalAmount: number) => {
    if (!completeTarget) return;
    setCompleteLoading(true);
    setBusyId(completeTarget._id);
    try {
      await updateBookingStatus(completeTarget._id, { status: "completed", finalAmount });
      toast.success("Repair completed. The customer has been notified to pay.");
      setCompleteTarget(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to complete this request."));
    } finally {
      setCompleteLoading(false);
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Technician workspace"
        title="Repair requests"
        description="Review incoming customer requests, accept or decline them, and keep each job's status up to date."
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
            <RequestSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={status ? `No ${status.replace("-", " ")} requests` : "No repair requests yet"}
          description={
            status
              ? "Try a different status filter to see your other incoming requests."
              : "When a customer books one of your approved services, their request will appear here for you to accept or decline."
          }
          action={
            status ? (
              <Button variant="outline" onClick={() => handleTabChange("")}>
                View all requests
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {bookings.map((booking) => {
              const busy = busyId === booking._id;
              const completed = booking.status === "completed";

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
                            <span className="text-slate-400">Customer: </span>
                            <span className="font-semibold text-slate-800">
                              {booking.customerName}
                            </span>
                          </span>
                        </p>
                        <p className="flex items-start gap-2">
                          <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="min-w-0 break-all">
                            <span className="text-slate-400">Email: </span>
                            <span className="font-semibold text-slate-800">
                              {booking.customerEmail}
                            </span>
                          </span>
                        </p>
                        <p className="flex items-start gap-2">
                          <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>
                            <span className="text-slate-400">Phone: </span>
                            <a
                              href={`tel:${booking.phone}`}
                              className="font-semibold text-teal-700 hover:underline"
                            >
                              {booking.phone}
                            </a>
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
                        <p className="flex items-start gap-2 sm:col-span-2">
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
                        {completed ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                              Final amount
                            </span>
                            <span className="text-lg font-extrabold text-slate-900">
                              {formatCurrency(booking.finalAmount)}
                            </span>
                            {booking.paymentStatus === "paid" ? (
                              <Badge tone="emerald">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Paid by customer
                              </Badge>
                            ) : (
                              <Badge tone="amber">Awaiting customer payment</Badge>
                            )}
                          </div>
                        ) : booking.status === "requested" ? (
                          <p className="text-xs text-slate-500">
                            Respond to this request: accept it to start the job, or reject it if you
                            can&apos;t take it on.
                          </p>
                        ) : booking.status === "accepted" ? (
                          <p className="text-xs text-slate-500">
                            Accepted — mark the repair as in progress when you start working.
                          </p>
                        ) : booking.status === "in-progress" ? (
                          <p className="text-xs text-slate-500">
                            Once the repair is finished, complete it and set the final amount for
                            the customer to pay.
                          </p>
                        ) : booking.status === "rejected" ? (
                          <p className="text-xs text-slate-500">You declined this request.</p>
                        ) : (
                          <p className="text-xs text-slate-500">The customer cancelled this request.</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {booking.status === "requested" ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() => setRejectTarget(booking)}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                            <Button
                              variant="success"
                              size="sm"
                              loading={busy && !rejectLoading}
                              onClick={() => void simpleTransition(booking, "accepted")}
                            >
                              {!(busy && !rejectLoading) ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                              Accept request
                            </Button>
                          </>
                        ) : null}

                        {booking.status === "accepted" ? (
                          <Button
                            size="sm"
                            loading={busy}
                            onClick={() => void simpleTransition(booking, "in-progress")}
                          >
                            {!busy ? <Play className="h-3.5 w-3.5" /> : null}
                            Start repair
                          </Button>
                        ) : null}

                        {booking.status === "in-progress" ? (
                          <Button
                            variant="success"
                            size="sm"
                            disabled={busy}
                            onClick={() => setCompleteTarget(booking)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark as completed
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            page={pagination?.page || page}
            totalPages={pagination?.totalPages || 0}
            onPageChange={setPage}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title="Reject this repair request?"
        description={
          rejectTarget
            ? `"${rejectTarget.customerName}" will see that their request for "${rejectTarget.serviceTitle}" was declined.`
            : undefined
        }
        confirmLabel="Reject request"
        cancelLabel="Keep it"
        tone="danger"
        loading={rejectLoading}
        onCancel={() => setRejectTarget(null)}
        onConfirm={() => void handleReject()}
      />

      <CompleteJobModal
        booking={completeTarget}
        loading={completeLoading}
        onCancel={() => {
          if (!completeLoading) setCompleteTarget(null);
        }}
        onConfirm={(amount) => void handleComplete(amount)}
      />
    </div>
  );
}
