import { api } from "@/lib/api/client";
import type { ApiListResponse, ApiResponse, Payment } from "@/lib/types";

export async function createCheckoutSession(bookingId: string) {
  const { data } = await api.post<
    ApiResponse<{ sessionId: string; url: string | null }>
  >("/api/payments/create-checkout-session", { bookingId });
  return data.data;
}

export async function listMyPayments(params: { page?: number; limit?: number } = {}) {
  const query: Record<string, number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;

  const { data } = await api.get<ApiListResponse<Payment>>("/api/payments/my-payments", {
    params: query,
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
  const query: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    query[key] = value;
  }
  const { data } = await api.get<ApiListResponse<Payment>>("/api/admin/payments", {
    params: query,
  });
  return data;
}
