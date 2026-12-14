export type Role = "customer" | "technician" | "admin";

export type BookingStatus =
  | "requested"
  | "accepted"
  | "in-progress"
  | "completed"
  | "rejected"
  | "cancelled";

export type PaymentStatus = "unpaid" | "paid";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export type ServiceSort =
  | "newest"
  | "oldest"
  | "price_asc"
  | "price_desc"
  | "title_asc";

export type User = {
  id: string;
  name: string;
  email: string;
  image: string;
  role: Role;
  phone: string;
  area: string;
  bio: string;
  createdAt: string;
  updatedAt: string;
};

export type Service = {
  _id: string;
  title: string;
  description: string;
  category: string;
  image: string;
  price: number;
  technicianEmail: string;
  technicianName: string;
  technicianImage: string;
  approvalStatus: ApprovalStatus;
  createdAt: string;
  updatedAt: string;
};

export type Booking = {
  _id: string;
  serviceId: string;
  serviceTitle: string;
  serviceImage: string;
  customerName: string;
  customerEmail: string;
  technicianName: string;
  technicianEmail: string;
  phone: string;
  address: string;
  preferredDate: string;
  problemDescription: string;
  status: BookingStatus;
  isActive?: boolean;
  paymentStatus: PaymentStatus;
  finalAmount: number | null;
  createdAt: string;
  updatedAt: string;
};

export type Payment = {
  _id: string;
  bookingId: string;
  customerEmail: string;
  technicianEmail: string;
  transactionId: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod: string;
  stripeEventId: string;
  createdAt: string;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ApiResponse<T> = {
  success: true;
  message?: string;
  data: T;
};

export type ApiListResponse<T> = {
  success: true;
  message?: string;
  data: T[];
  pagination: Pagination;
};

export type DashboardStats = {
  totalUsers: number;
  totalTechnicians: number;
  totalCustomers: number;
  totalAdmins: number;
  totalServices: number;
  pendingServices: number;
  totalBookings: number;
  completedBookings: number;
  totalPaidRevenue: number;
  currency: string;
};

export type UploadedImage = {
  url: string;
  displayUrl?: string;
  width?: number;
  height?: number;
  size?: number;
  mimeType?: string;
};
