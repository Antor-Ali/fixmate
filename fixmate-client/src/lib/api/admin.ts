import { api } from "@/lib/api/client";
import type {
  ApiListResponse,
  ApiResponse,
  Booking,
  BookingStatus,
  DashboardStats,
  Payment,
  PaymentStatus,
  Role,
  Service,
  ServiceSort,
  User,
} from "@/lib/types";

function compactParams(params: Record<string, unknown>) {
  const result: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && value.trim() === "") continue;
    result[key] = value as string | number;
  }
  return result;
}

export async function getAdminStats() {
  const { data } = await api.get<ApiResponse<DashboardStats>>("/api/admin/stats");
  return data.data;
}

export async function listUsers(params: {
  page?: number;
  limit?: number;
  role?: Role;
  search?: string;
} = {}) {
  const { data } = await api.get<ApiListResponse<User>>("/api/admin/users", {
    params: compactParams(params),
  });
  return data;
}

export async function updateUserRole(id: string, role: Role) {
  const { data } = await api.patch<ApiResponse<User>>(`/api/admin/users/${id}/role`, { role });
  return data;
}

export async function listAllServices(params: {
  page?: number;
  limit?: number;
  approvalStatus?: "pending" | "approved" | "rejected";
  category?: string;
  search?: string;
  sort?: ServiceSort;
} = {}) {
  const { data } = await api.get<ApiListResponse<Service>>("/api/admin/services", {
    params: compactParams(params),
  });
  return data;
}

export async function listAllBookings(params: {
  page?: number;
  limit?: number;
  status?: BookingStatus;
  paymentStatus?: PaymentStatus;
  search?: string;
} = {}) {
  const { data } = await api.get<ApiListResponse<Booking>>("/api/admin/bookings", {
    params: compactParams(params),
  });
  return data;
}

export async function listAllPayments(params: {
  page?: number;
  limit?: number;
  status?: string;
  customerEmail?: string;
  technicianEmail?: string;
  bookingId?: string;
} = {}) {
  const { data } = await api.get<ApiListResponse<Payment>>("/api/admin/payments", {
    params: compactParams(params),
  });
  return data;
}
