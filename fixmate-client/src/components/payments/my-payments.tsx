"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  BadgeDollarSign,
  Banknote,
  CreditCard,
  Receipt,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { StatCard } from "@/components/ui/stat-card";
import { useAuth } from "@/components/providers/auth-provider";
import { getErrorMessage } from "@/lib/api/client";
import { listMyPayments } from "@/lib/api/payments";
import { DASHBOARD_PAGE_SIZE } from "@/lib/constants";
import { formatCurrency, formatDateTime, shortId } from "@/lib/format";
import type { Pagination as PaginationMeta, Payment } from "@/lib/types";
import { cn } from "@/lib/utils";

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

export function MyPayments() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isTechnician = user?.role === "technician";
  const isAdmin = user?.role === "admin";

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listMyPayments({ page, limit: DASHBOARD_PAGE_SIZE });
      setPayments(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load payment history."));
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  const pageTotal = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const currency = payments[0]?.currency || "usd";

  const title = isTechnician ? "Payments received" : isAdmin ? "All payments" : "Payment history";
  const description = isTechnician
    ? "Payments customers have made for your completed repairs. Amounts and transaction IDs come straight from Stripe."
    : isAdmin
      ? "Every successful payment on the platform, newest first."
      : "Every completed repair you've paid for, with transaction references from Stripe.";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Payments"
        title={title}
        description={description}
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
          label={isTechnician ? "Payments received" : "Payments recorded"}
          value={pagination?.total ?? 0}
          icon={Receipt}
          tone="teal"
          hint="Total matching transactions"
        />
        <StatCard
          label="Shown on this page"
          value={formatCurrency(pageTotal, currency)}
          icon={isTechnician ? Banknote : BadgeDollarSign}
          tone="emerald"
          hint={`Up to ${DASHBOARD_PAGE_SIZE} payments per page`}
        />
        <StatCard
          label="Payment method"
          value={payments[0]?.paymentMethod ? payments[0].paymentMethod.toUpperCase() : "—"}
          icon={Wallet}
          tone="blue"
          hint="Processed securely by Stripe"
        />
      </div>

      {loading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payments yet"
          description={
            isTechnician
              ? "When a customer pays for one of your completed repairs, the transaction will appear here."
              : isAdmin
                ? "No payments have been recorded on the platform yet."
                : "Once you pay for a completed repair, your Stripe transaction will appear here."
          }
          action={
            !isTechnician && !isAdmin ? (
              <Link href="/services" className={buttonClasses({ variant: "outline" })}>
                Browse services
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">Date</th>
                  <th scope="col" className="px-4 py-3 font-bold">Amount</th>
                  <th scope="col" className="px-4 py-3 font-bold">Status</th>
                  <th scope="col" className="px-4 py-3 font-bold">Method</th>
                  <th scope="col" className="px-4 py-3 font-bold">Booking</th>
                  <th scope="col" className="px-4 py-3 font-bold">Transaction</th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {isTechnician ? "Customer" : "Technician"}
                  </th>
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
                    <td className="max-w-[220px] truncate px-4 py-3.5 text-xs text-slate-600">
                      {isTechnician ? payment.customerEmail : payment.technicianEmail}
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
