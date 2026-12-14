"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  RefreshCw,
  Search,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { ApprovalStatusBadge } from "@/components/ui/status-badges";
import { ServiceImage } from "@/components/services/service-image";
import { getErrorMessage } from "@/lib/api/client";
import { listAllServices } from "@/lib/api/admin";
import { updateServiceApproval } from "@/lib/api/services";
import { CATEGORY_NAMES, DASHBOARD_PAGE_SIZE } from "@/lib/constants";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type {
  ApprovalStatus,
  Pagination as PaginationMeta,
  Service,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type ApprovalFilter = ApprovalStatus | "";

export function AdminServices() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [approvalStatus, setApprovalStatus] = useState<ApprovalFilter>("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  const [services, setServices] = useState<Service[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listAllServices({
        page,
        limit: DASHBOARD_PAGE_SIZE,
        approvalStatus: approvalStatus || undefined,
        category: category || undefined,
        search: search || undefined,
        sort: "newest",
      });
      setServices(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load services."));
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, [approvalStatus, category, page, search]);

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
    setApprovalStatus("");
    setCategory("");
    setPage(1);
  };

  const handleApproval = async (service: Service, next: "approved" | "rejected") => {
    setBusyId(service._id);
    try {
      await updateServiceApproval(service._id, next);
      toast.success(
        next === "approved" ? `"${service.title}" is now live.` : `"${service.title}" was rejected.`,
      );
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update this service."));
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters = Boolean(search || approvalStatus || category);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin · Marketplace"
        title="Service approvals"
        description="Review every technician listing. Approved services are visible to customers; pending and rejected ones are hidden."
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
              placeholder="Search by title, description, category or technician…"
              className="pl-10"
              aria-label="Search all services"
              maxLength={100}
            />
          </div>
          <Select
            value={approvalStatus}
            onChange={(event) => {
              setApprovalStatus(event.target.value as ApprovalFilter);
              setPage(1);
            }}
            aria-label="Filter by approval status"
            className="xl:w-44"
          >
            <option value="">All approval states</option>
            <option value="pending">Pending review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </Select>
          <Select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="xl:w-48"
          >
            <option value="">All categories</option>
            {CATEGORY_NAMES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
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
            <div key={index} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex gap-4">
                <Skeleton className="h-32 w-48 shrink-0" />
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
      ) : services.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No services found"
          description={
            hasFilters
              ? "No listings match these filters. Try a different status, category or keyword."
              : "No services have been created yet."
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
            {services.map((service) => {
              const busy = busyId === service._id;
              return (
                <article
                  key={service._id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50 sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <ServiceImage
                      src={service.image}
                      alt={service.title}
                      className="h-36 w-full shrink-0 rounded-xl sm:h-32 sm:w-48"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone="teal">{service.category}</Badge>
                            <ApprovalStatusBadge status={service.approvalStatus} />
                          </div>
                          <h2 className="mt-1.5 text-base font-extrabold leading-snug text-slate-900">
                            {service.title}
                          </h2>
                        </div>
                        <p className="text-lg font-extrabold tracking-tight text-slate-900">
                          {formatCurrency(service.price)}
                        </p>
                      </div>

                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">
                        {service.description}
                      </p>

                      <div className="mt-3 flex items-center gap-2.5 text-xs text-slate-500">
                        <Avatar
                          name={service.technicianName}
                          src={service.technicianImage}
                          size="sm"
                        />
                        <span className="min-w-0 truncate">
                          <span className="font-semibold text-slate-700">
                            {service.technicianName}
                          </span>{" "}
                          · {service.technicianEmail}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                        <p className="text-xs text-slate-400">
                          Created {formatDateTime(service.createdAt)} · Updated{" "}
                          {formatDateTime(service.updatedAt)}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          {service.approvalStatus === "approved" ? (
                            <a
                              href={`/services/${service._id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-bold text-teal-700 hover:text-teal-800"
                            >
                              View listing
                            </a>
                          ) : null}
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busy || service.approvalStatus === "rejected"}
                            onClick={() => void handleApproval(service, "rejected")}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {service.approvalStatus === "rejected" ? "Rejected" : "Reject"}
                          </Button>
                          <Button
                            variant="success"
                            size="sm"
                            loading={busy}
                            disabled={service.approvalStatus === "approved"}
                            onClick={() => void handleApproval(service, "approved")}
                          >
                            {!(busy && service.approvalStatus !== "approved") ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : null}
                            {service.approvalStatus === "approved" ? "Approved" : "Approve"}
                          </Button>
                        </div>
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
    </div>
  );
}
