"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { ServiceCard, ServicesGridSkeleton } from "@/components/services/service-card";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/form";
import { Pagination } from "@/components/ui/pagination";
import { listServices } from "@/lib/api/services";
import { getErrorMessage } from "@/lib/api/client";
import {
  CATEGORY_NAMES,
  PAGE_SIZE,
  SERVICE_SORT_OPTIONS,
} from "@/lib/constants";
import type { Service, ServiceSort } from "@/lib/types";

const validSorts = new Set<string>(SERVICE_SORT_OPTIONS.map((option) => option.value));

export function ServicesBrowser() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const qSearch = searchParams.get("search")?.trim() || "";
  const qCategory = searchParams.get("category")?.trim() || "";
  const rawSort = searchParams.get("sort") || "newest";
  const qSort = (validSorts.has(rawSort) ? rawSort : "newest") as ServiceSort;
  const parsedPage = Number(searchParams.get("page"));
  const qPage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [searchInput, setSearchInput] = useState(qSearch);
  const [services, setServices] = useState<Service[]>([]);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(qSearch);
  }, [qSearch]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listServices({
        page: qPage,
        limit: PAGE_SIZE,
        search: qSearch || undefined,
        category: qCategory || undefined,
        sort: qSort,
      });
      setServices(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load services right now."));
      setServices([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }, [qPage, qSearch, qCategory, qSort]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateQuery = useCallback(
    (
      updates: { search?: string | null; category?: string | null; sort?: string | null; page?: number | null },
      resetPage = true,
    ) => {
      const params = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === undefined || value === "") {
          params.delete(key);
        } else if (key === "sort" && value === "newest") {
          params.delete(key);
        } else if (key === "page" && Number(value) === 1) {
          params.delete(key);
        } else {
          params.set(key, String(value));
        }
      }
      if (resetPage) params.delete("page");

      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateQuery({ search: searchInput.trim() || null });
  };

  const hasFilters = Boolean(qSearch || qCategory || qSort !== "newest");

  const clearFilters = () => {
    setSearchInput("");
    router.push(pathname, { scroll: false });
  };

  const categoryOptions = qCategory && !CATEGORY_NAMES.includes(qCategory)
    ? [qCategory, ...CATEGORY_NAMES]
    : CATEGORY_NAMES;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50 sm:p-5">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by service, category or technician…"
              className="pl-10"
              aria-label="Search services"
              maxLength={100}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-center">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="hidden h-4 w-4 shrink-0 text-slate-400 lg:block" />
              <Select
                value={qCategory}
                onChange={(event) => updateQuery({ category: event.target.value || null })}
                aria-label="Filter by category"
                className="sm:min-w-[190px]"
              >
                <option value="">All categories</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </div>

            <Select
              value={qSort}
              onChange={(event) => updateQuery({ sort: event.target.value })}
              aria-label="Sort services"
              className="sm:min-w-[180px]"
            >
              {SERVICE_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>

            <Button type="submit" className="lg:px-5">
              <Search className="h-4 w-4" />
              Search
            </Button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">
            {loading
              ? "Searching services…"
              : pagination
                ? `${pagination.total} approved service${pagination.total === 1 ? "" : "s"} found`
                : "Approved services only"}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <ServicesGridSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : services.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No services match your search"
          description={
            hasFilters
              ? "Try a different keyword, category or sort order, or clear the filters to see everything."
              : "No approved services are listed yet. Check back soon — technicians are joining the platform."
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
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard key={service._id} service={service} />
            ))}
          </div>
          <Pagination
            page={pagination?.page || qPage}
            totalPages={pagination?.totalPages || 0}
            onPageChange={(page) => updateQuery({ page }, false)}
            className="pt-2"
          />
        </>
      )}
    </div>
  );
}
