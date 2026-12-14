"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { RefreshCw, Search, ShieldCheck, Users, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { RoleBadge } from "@/components/ui/status-badges";
import { useAuth } from "@/components/providers/auth-provider";
import { getErrorMessage } from "@/lib/api/client";
import { listUsers, updateUserRole } from "@/lib/api/admin";
import { DASHBOARD_PAGE_SIZE, ROLE_LABEL, ROLES } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type { Pagination as PaginationMeta, Role, User } from "@/lib/types";
import { cn } from "@/lib/utils";

type RoleFilter = Role | "";

export function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<RoleFilter>("");
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [roleChange, setRoleChange] = useState<{ user: User; nextRole: Role } | null>(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listUsers({
        page,
        limit: DASHBOARD_PAGE_SIZE,
        role: role || undefined,
        search: search || undefined,
      });
      setUsers(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load users."));
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, role, search]);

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
    setRole("");
    setPage(1);
  };

  const handleRoleUpdate = async () => {
    if (!roleChange) return;
    setUpdating(true);
    try {
      await updateUserRole(roleChange.user.id, roleChange.nextRole);
      toast.success(
        `${roleChange.user.name} is now a ${ROLE_LABEL[roleChange.nextRole].toLowerCase()}.`,
      );
      setRoleChange(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update this user's role."));
    } finally {
      setUpdating(false);
    }
  };

  const hasFilters = Boolean(search || role);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin · Accounts"
        title="Manage users"
        description="Every FixMate account lives here. Review customer and technician accounts and adjust roles when needed."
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
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name, email, phone or area…"
              className="pl-10"
              aria-label="Search users"
              maxLength={100}
            />
          </div>
          <Select
            value={role}
            onChange={(event) => {
              setRole(event.target.value as RoleFilter);
              setPage(1);
            }}
            aria-label="Filter by role"
            className="sm:w-44"
          >
            <option value="">All roles</option>
            {ROLES.map((item) => (
              <option key={item} value={item}>
                {ROLE_LABEL[item]}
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
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description={
            hasFilters
              ? "No accounts match this search and role filter. Try different criteria."
              : "There are no registered users yet."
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
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">User</th>
                  <th scope="col" className="px-4 py-3 font-bold">Role</th>
                  <th scope="col" className="px-4 py-3 font-bold">Contact</th>
                  <th scope="col" className="px-4 py-3 font-bold">Joined</th>
                  <th scope="col" className="px-4 py-3 font-bold">Change role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => {
                  const isSelf = currentUser?.id === user.id;
                  return (
                    <tr key={user.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={user.name} src={user.image} />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate text-sm font-bold text-slate-900">
                              {user.name}
                              {isSelf ? (
                                <Badge tone="teal" className="px-1.5 py-0.5 text-[10px]">
                                  You
                                </Badge>
                              ) : null}
                            </p>
                            <p className="truncate text-xs text-slate-500">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <p>{user.phone || "No phone"}</p>
                        <p className="text-slate-400">{user.area || "No area set"}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        {isSelf ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Can&apos;t change your own role
                          </span>
                        ) : (
                          <Select
                            value={user.role}
                            onChange={(event) =>
                              setRoleChange({
                                user,
                                nextRole: event.target.value as Role,
                              })
                            }
                            aria-label={`Change role for ${user.name}`}
                            className="h-9 py-1.5 text-xs"
                            disabled={updating}
                          >
                            {ROLES.map((item) => (
                              <option key={item} value={item}>
                                {ROLE_LABEL[item]}
                              </option>
                            ))}
                          </Select>
                        )}
                      </td>
                    </tr>
                  );
                })}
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

      <ConfirmDialog
        open={Boolean(roleChange)}
        title="Change this user's role?"
        description={
          roleChange
            ? `${roleChange.user.name} (${roleChange.user.email}) will become a ${ROLE_LABEL[roleChange.nextRole].toLowerCase()}. This changes what they can access across FixMate.`
            : undefined
        }
        confirmLabel="Update role"
        cancelLabel="Cancel"
        tone="primary"
        loading={updating}
        onCancel={() => setRoleChange(null)}
        onConfirm={() => void handleRoleUpdate()}
      >
        {roleChange ? (
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3 text-sm">
            <span className="text-slate-500">Role</span>
            <span className="flex items-center gap-2">
              <RoleBadge role={roleChange.user.role} />
              <span className="text-slate-300">→</span>
              <RoleBadge role={roleChange.nextRole} />
            </span>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
