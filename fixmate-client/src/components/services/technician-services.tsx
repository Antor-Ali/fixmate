"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  Info,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ServiceFormModal } from "@/components/services/service-form-modal";
import { ServiceImage } from "@/components/services/service-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { ApprovalStatusBadge } from "@/components/ui/status-badges";
import { getErrorMessage } from "@/lib/api/client";
import { deleteService, listMyServices } from "@/lib/api/services";
import { DASHBOARD_PAGE_SIZE } from "@/lib/constants";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type {
  ApprovalStatus,
  Pagination as PaginationMeta,
  Service,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type ApprovalFilter = ApprovalStatus | "";

const approvalFilters: { value: ApprovalFilter; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "approved", label: "Approved" },
  { value: "pending", label: "Pending review" },
  { value: "rejected", label: "Rejected" },
];

function ServiceRowSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
      <div className="flex flex-col gap-4 sm:flex-row">
        <Skeleton className="h-32 w-full shrink-0 rounded-xl sm:w-48" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/4" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>
    </div>
  );
}

export function TechnicianServices() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [approvalStatus, setApprovalStatus] = useState<ApprovalFilter>("");
  const [page, setPage] = useState(1);

  const [services, setServices] = useState<Service[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listMyServices({
        page,
        limit: DASHBOARD_PAGE_SIZE,
        approvalStatus: approvalStatus || undefined,
        search: search || undefined,
        sort: "newest",
      });
      setServices(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load your services."));
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, [page, approvalStatus, search]);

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
    setPage(1);
  };

  const openCreate = () => {
    setEditingService(null);
    setModalOpen(true);
  };

  const openEdit = (service: Service) => {
    setEditingService(service);
    setModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteService(deleteTarget._id);
      toast.success("Service deleted.");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to delete this service."));
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(search || approvalStatus);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Technician workspace"
        title="My services"
        description="Create the repairs you offer, keep descriptions and pricing current, and track admin approval."
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add service
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-teal-100 bg-teal-50/70 px-4 py-3 text-xs leading-relaxed text-teal-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          New services start as <span className="font-bold">pending</span> until an admin approves
          them. Editing a service sends it back for review. Services with active bookings
          can&apos;t be deleted.
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search your services…"
              className="pl-10"
              aria-label="Search your services"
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
            className="sm:w-48"
          >
            {approvalFilters.map((filter) => (
              <option key={filter.value || "all"} value={filter.value}>
                {filter.label}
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
            <ServiceRowSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Package}
          title={hasFilters ? "No services match your filters" : "You haven't listed any services yet"}
          description={
            hasFilters
              ? "Try a different keyword or approval status, or clear the filters."
              : "Create your first repair service. Once an admin approves it, customers can find and book it."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Add your first service
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {services.map((service) => (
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
                        <h2 className="text-base font-extrabold leading-snug text-slate-900">
                          {service.title}
                        </h2>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge tone="teal">{service.category}</Badge>
                          <ApprovalStatusBadge status={service.approvalStatus} />
                        </div>
                      </div>
                      <p className="text-lg font-extrabold tracking-tight text-slate-900">
                        {formatCurrency(service.price)}
                      </p>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">
                      {service.description}
                    </p>

                    {service.approvalStatus === "rejected" ? (
                      <p className="mt-2 text-xs font-medium text-rose-600">
                        This service was rejected by an admin. Update the details and resubmit it
                        for review.
                      </p>
                    ) : service.approvalStatus === "pending" ? (
                      <p className="mt-2 text-xs font-medium text-amber-600">
                        Waiting for an admin to review this listing. It is hidden from customers
                        until approved.
                      </p>
                    ) : null}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <p className="text-xs text-slate-400">
                        Updated {formatDateTime(service.updatedAt)}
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
                        <Button variant="outline" size="sm" onClick={() => openEdit(service)}>
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => setDeleteTarget(service)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
              Refresh list
            </button>
            <Pagination
              page={pagination?.page || page}
              totalPages={pagination?.totalPages || 0}
              onPageChange={setPage}
            />
          </div>
        </>
      )}

      <ServiceFormModal
        open={modalOpen}
        service={editingService}
        onClose={() => {
          setModalOpen(false);
          setEditingService(null);
        }}
        onSaved={() => void load()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this service?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" will be permanently removed from FixMate. This can't be undone.`
            : undefined
        }
        confirmLabel="Delete service"
        cancelLabel="Keep service"
        tone="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
