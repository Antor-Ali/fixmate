import { api } from "@/lib/api/client";
import type {
  ApiListResponse,
  ApiResponse,
  ApprovalStatus,
  Service,
  ServiceSort,
  UploadedImage,
} from "@/lib/types";

export type ServiceListParams = {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  sort?: ServiceSort;
};

export type MyServiceListParams = ServiceListParams & {
  approvalStatus?: ApprovalStatus;
};

export type ServicePayload = {
  title: string;
  description: string;
  category: string;
  image: string;
  price: number;
};

function compactParams(params: Record<string, unknown>) {
  const result: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && value.trim() === "") continue;
    result[key] = value as string | number;
  }
  return result;
}

/** Public catalogue: approved services only. */
export async function listServices(params: ServiceListParams = {}) {
  const { data } = await api.get<ApiListResponse<Service>>("/api/services", {
    params: compactParams(params),
  });
  return data;
}

export async function getService(id: string) {
  const { data } = await api.get<ApiResponse<Service>>(`/api/services/${id}`);
  return data.data;
}

export async function createService(payload: ServicePayload) {
  const { data } = await api.post<ApiResponse<Service>>("/api/services", payload);
  return data;
}

export async function updateService(id: string, payload: Partial<ServicePayload>) {
  const { data } = await api.patch<ApiResponse<Service>>(`/api/services/${id}`, payload);
  return data;
}

export async function deleteService(id: string) {
  await api.delete(`/api/services/${id}`);
}

export async function listMyServices(params: MyServiceListParams = {}) {
  const { data } = await api.get<ApiListResponse<Service>>(
    "/api/services/technician/my-services",
    { params: compactParams(params) },
  );
  return data;
}

/**
 * The API exposes "my services" as a paginated list (no detail endpoint for
 * unapproved services), so the edit screen looks up the service page by page.
 */
export async function findMyServiceById(id: string): Promise<Service | null> {
  let page = 1;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const result = await listMyServices({ page, limit: 50, sort: "newest" });
    const found = result.data.find((service) => service._id === id);
    if (found) return found;
    if (!result.pagination.totalPages || page >= result.pagination.totalPages) {
      return null;
    }
    page += 1;
  }
  return null;
}

export async function uploadServiceImage(file: File) {
  const formData = new FormData();
  formData.append("image", file);
  const { data } = await api.post<ApiResponse<UploadedImage>>(
    "/api/services/upload-image",
    formData,
  );
  return data.data;
}

export async function updateServiceApproval(id: string, approvalStatus: "approved" | "rejected") {
  const { data } = await api.patch<ApiResponse<Service>>(`/api/services/${id}/approval`, {
    approvalStatus,
  });
  return data;
}
