import { api } from "@/lib/api/client";
import type {
  ApiListResponse,
  ApiResponse,
  Booking,
  BookingStatus,
} from "@/lib/types";

export type CreateBookingPayload = {
  serviceId: string;
  phone: string;
  address: string;
  preferredDate: string;
  problemDescription: string;
};

export type BookingListParams = {
  page?: number;
  limit?: number;
  status?: BookingStatus;
};

function compactParams(params: Record<string, unknown>) {
  const result: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    result[key] = value as string | number;
  }
  return result;
}

export async function createBooking(payload: CreateBookingPayload) {
  const { data } = await api.post<ApiResponse<Booking>>("/api/bookings", payload, {
    timeout: 30000,
  });
  return data;
}

export async function listMyBookings(params: BookingListParams = {}) {
  const { data } = await api.get<ApiListResponse<Booking>>("/api/bookings/my-bookings", {
    params: compactParams(params),
  });
  return data;
}

export async function listTechnicianRequests(params: BookingListParams = {}) {
  const { data } = await api.get<ApiListResponse<Booking>>(
    "/api/bookings/technician/requests",
    { params: compactParams(params) },
  );
  return data;
}

export async function getBooking(id: string) {
  const { data } = await api.get<ApiResponse<Booking>>(`/api/bookings/${id}`);
  return data.data;
}

export async function updateBookingStatus(
  id: string,
  payload: { status: "accepted" | "rejected" | "in-progress" | "completed"; finalAmount?: number },
) {
  const { data } = await api.patch<ApiResponse<Booking>>(`/api/bookings/${id}/status`, payload);
  return data;
}

export async function cancelBooking(id: string) {
  const { data } = await api.patch<ApiResponse<Booking>>(`/api/bookings/${id}/cancel`);
  return data;
}
