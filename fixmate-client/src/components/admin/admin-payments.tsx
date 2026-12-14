"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  BadgeDollarSign,
  CircleDollarSign,
  CreditCard,
  RefreshCw,
  Receipt,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { StatCard } from "@/components/ui/stat-card";
import { getErrorMessage } from "@/lib/api/client";
import { getAdminStats, listAllPayments } from "@/lib/api/admin";
import { DASHBOARD_PAGE_SIZE } from "@/lib/constants";
import { formatCurrency, formatDateTime, shortId } from "@/lib/format";
import type { Pagination as PaginationMeta, Payment } from "@/lib/types";
import { cn } from "@/lib/utils";

type AppliedFilters = {
  status: string;
  customerEmail: string;
  technicianEmail: string;
  bookingId: string;
};

const EMPTY_FILTERS: AppliedFilters = {
  status: "",
  customerEmail: "",
  technicianEmail: "",
  bookingId: "",
};

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

function PaymentStatusPill({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const tone =
    normalized === "succeeded" || normalized === "paid"
      ? "emerald"
      : normalized === "pending"
        ? "amber"
        : normalized === "failed"
          ? "rose"
          : "neutral";
  return <Badge tone={tone}>{status}</Badge>;
}

export function AdminPayments() {
  const [statusInput, setStatusInput] = useState("");
  const [customerInput, setCustomerInput] = useState("");
  const [technicianInput, setTechnicianInput] = useState("");
  const [bookingInput, setBookingInput] = useState("");
  const [filterError, setFilterError] = useState<string | null>(null);
  const [applied, setApplied] = useState<AppliedFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [payments, setPayments] = useState<Payment[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revenue, setRevenue] = useState<{ amount: number; currency: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const paymentsResult = await listAllPayments({
        page,
        limit: DASHBOARD_PAGE_SIZE,
        status: applied.status || undefined,
        customerEmail: applied.customerEmail || undefined,
        technicianEmail: applied.technicianEmail || undefined,
        bookingId: applied.bookingId || undefined,
      });
      setPayments(paymentsResult.data);
      setPagination(paymentsResult.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load payments."));
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let active = true;
    getAdminStats()
      .then((stats) => {
        if (active) {
          setRevenue({ amount: stats.totalPaidRevenue, currency: stats.currency });
        }
      })
      .catch(() => {
        // Revenue is a nice-to-have summary; the table still works without it.
      });
    return () => {
      active = false;
    };
  }, []);

  const handleApply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const bookingId = bookingInput.trim();
    if (bookingId && !OBJECT_ID_PATTERN.test(bookingId)) {
      setFilterError("Booking ID must be the 24-character ID shown on a booking.");
      return;
    }
    setFilterError(null);
    setPage(1);
    setApplied({
      status: statusInput,
      customerEmail: customerInput.trim().toLowerCase(),
      technicianEmail: technicianInput.trim().toLowerCase(),
      bookingId,
    });
  };

  const clearFilters = () => {
    setStatusInput("");
    setCustomerInput("");
    setTechnicianInput("");
    setBookingInput("");
    setFilterError(null);
    setPage(1);
    setApplied(EMPTY_FILTERS);
  };

  const hasFilters = Boolean(
    applied.status || applied.customerEmail || applied.technicianEmail || applied.bookingId,
  );

  const pageTotal = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const pageCurrency = payments[0]?.currency || revenue?.currency || "usd";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin · Finance"
        title="Payments & revenue"
        description="Every transaction recorded by the Stripe webhook. Filter by status, customer, technician or booking reference."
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

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Platform revenue"
          value={revenue ? formatCurrency(revenue.amount, revenue.currency) : "—"}
          icon={CircleDollarSign}
          tone="emerald"
          hint="All succeeded payments"
        />
        <StatCard
          label="Matching payments"
          value={pagination?.total ?? 0}
          icon={Receipt}
          tone="teal"
          hint={hasFilters ? "With current filters applied" : "Total transactions recorded"}
        />
        <StatCard
          label="Shown on this page"
          value={formatCurrency(pageTotal, pageCurrency)}
          icon={BadgeDollarSign}
          tone="blue"
          hint={`Up to ${DASHBOARD_PAGE_SIZE} payments per page`}
        />
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50">
        <form onSubmit={handleApply} className="grid gap-3 md:grid-cols-2 xl:grid-cols-[0.8fr_1.2fr_1.2fr_1.2fr_auto] xl:items-end">
          <div>
            <label htmlFor="payment-status-filter" className="mb-1.5 block text-xs font-semibold text-slate-600">
              Status
            </label>
            <Select
              id="payment-status-filter"
              value={statusInput}
              onChange={(event) => setStatusInput(event.target.value)}
            >
              <option value="">All statuses</option>
              <option value="succeeded">Succeeded</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </Select>
          </div>
          <div>
            <label htmlFor="payment-customer-filter" className="mb-1.5 block text-xs font-semibold text-slate-600">
              Customer email
            </label>
            <Input
              id="payment-customer-filter"
              type="email"
              value={customerInput}
              onChange={(event) => setCustomerInput(event.target.value)}
              placeholder="customer@example.com"
            />
          </div>
          <div>
            <label htmlFor="payment-technician-filter" className="mb-1.5 block text-xs font-semibold text-slate-600">
              Technician email
            </label>
            <Input
              id="payment-technician-filter"
              type="email"
              value={technicianInput}
              onChange={(event) => setTechnicianInput(event.target.value)}
              placeholder="technician@example.com"
            />
          </div>
          <div>
            <label htmlFor="payment-booking-filter" className="mb-1.5 block text-xs font-semibold text-slate-600">
              Booking ID
            </label>
            <Input
              id="payment-booking-filter"
              value={bookingInput}
              onChange={(event) => setBookingInput(event.target.value)}
              placeholder="24-character booking ID"
              className="font-mono text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button type="submit" variant="secondary">
              <Search className="h-4 w-4" />
              Apply
            </Button>
            {hasFilters || filterError ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-teal-700 hover:text-teal-800"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            ) : null}
          </div>
        </form>
        {filterError ? (
          <p className="mt-2.5 text-xs font-medium text-rose-600" role="alert">
            {filterError}
          </p>
        ) : null}
      </div>

      {loading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payments found"
          description={
            hasFilters
              ? "No transactions match these filters. Try different criteria or clear them."
              : "No payments have been recorded on the platform yet."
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
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">Date</th>
                  <th scope="col" className="px-4 py-3 font-bold">Amount</th>
                  <th scope="col" className="px-4 py-3 font-bold">Status</th>
                  <th scope="col" className="px-4 py-3 font-bold">Method</th>
                  <th scope="col" className="px-4 py-3 font-bold">Customer</th>
                  <th scope="col" className="px-4 py-3 font-bold">Technician</th>
                  <th scope="col" className="px-4 py-3 font-bold">Booking</th>
                  <th scope="col" className="px-4 py-3 font-bold">Transaction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((payment) => (
                  <tr key={payment._id} className="transition hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                      {formatDateTime(payment.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="font-extrabold text-slate-900">
                        {formatCurrency(payment.amount, payment.currency)}
                      </span>
                      <span className="ml-1 text-[10px] font-bold uppercase text-slate-400">
                        {payment.currency}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <PaymentStatusPill status={payment.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs capitalize text-slate-600">
                      {payment.paymentMethod || "—"}
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3.5 text-xs text-slate-600">
                      {payment.customerEmail}
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3.5 text-xs text-slate-600">
                      {payment.technicianEmail}
                    </td>
                    <td
                      className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-500"
                      title={payment.bookingId}
                    >
                      {shortId(payment.bookingId)}
                    </td>
                    <td
                      className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-500"
                      title={payment.transactionId}
                    >
                      {shortId(payment.transactionId, 8)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination
        page={pagination?.page || page}
        totalPages={pagination?.totalPages || 0}
        onPageChange={setPage}
      />
    </div>
  );
}
