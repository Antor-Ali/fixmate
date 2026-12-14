"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  CalendarCheck,
  CalendarDays,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  UserRound,
  Wrench,
  X,
} from "lucide-react";
import { BookingTimeline } from "@/components/bookings/booking-timeline";
import { ServiceImage } from "@/components/services/service-image";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badges";
import { getErrorMessage } from "@/lib/api/client";
import { listAllBookings } from "@/lib/api/admin";
import {
  BOOKING_STATUS_OPTIONS,
  DASHBOARD_PAGE_SIZE,
} from "@/lib/constants";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type {
  Booking,
  BookingStatus,
  Pagination as PaginationMeta,
  PaymentStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type StatusFilter = BookingStatus | "";
type PaymentFilter = PaymentStatus | "";

export function AdminBookings() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentFilter>("");
  const [page, setPage] = useState(1);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listAllBookings({
        page,
        limit: DASHBOARD_PAGE_SIZE,
        status: status || undefined,
        paymentStatus: paymentStatus || undefined,
        search: search || undefined,
      });
      setBookings(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load bookings."));
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [page, paymentStatus, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPaymentStatus("");
    setPage(1);
  };

  const hasFilters = Boolean(search || status || paymentStatus);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin · Bookings"
        title="All bookings"
        description="Monitor every repair request on FixMate — who booked, which technician is assigned, current status and payment state."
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

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by customer, technician, email or service…"
              className="pl-10"
              aria-label="Search bookings"
              maxLength={100}
            />
          </div>
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as StatusFilter);
              setPage(1);
            }}
            aria-label="Filter by booking status"
            className="xl:w-44"
          >
            <option value="">All statuses</option>
            {BOOKING_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value as PaymentFilter);
              setPage(1);
            }}
            aria-label="Filter by payment status"
            className="xl:w-40"
          >
            <option value="">All payments</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
          </Select>
          <Button type="submit" variant="secondary">
            <Search className="h-4 w-4" />
            Search
          </Button>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          ) : null}
        </form>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex gap-4">
                <Skeleton className="h-24 w-32 shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No bookings found"
          description={
            hasFilters
              ? "No repair requests match these filters. Try different criteria."
              : "No customers have booked a repair yet."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {bookings.map((booking) => (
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
                          Booking {booking._id} · Requested {formatDateTime(booking.createdAt)}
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
                        <span className="min-w-0 break-words">
                          <span className="text-slate-400">Customer: </span>
                          <span className="font-semibold text-slate-800">
                            {booking.customerName}
                          </span>{" "}
                          <span className="text-slate-500">({booking.customerEmail})</span>
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="min-w-0 break-words">
                          <span className="text-slate-400">Technician: </span>
                          <span className="font-semibold text-slate-800">
                            {booking.technicianName}
                          </span>{" "}
                          <span className="text-slate-500">({booking.technicianEmail})</span>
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
                      <p className="flex items-start gap-2">
                        <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          <span className="text-slate-400">Final amount: </span>
                          <span className="font-semibold text-slate-800">
                            {booking.finalAmount != null
                              ? formatCurrency(booking.finalAmount)
                              : "Not set yet"}
                          </span>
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
                </div>
              </article>
            ))}
          </div>

          <Pagination
            page={pagination?.page || page}
            totalPages={pagination?.totalPages || 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
