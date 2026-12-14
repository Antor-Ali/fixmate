import { ObjectId } from "mongodb";
import { ApiError } from "./ApiError.js";

export const ROLE = Object.freeze({
  CUSTOMER: "customer",
  TECHNICIAN: "technician",
  ADMIN: "admin",
});

export const ROLES = Object.freeze(Object.values(ROLE));

export const BOOKING_STATUS = Object.freeze({
  REQUESTED: "requested",
  ACCEPTED: "accepted",
  IN_PROGRESS: "in-progress",
  COMPLETED: "completed",
  REJECTED: "rejected",
  CANCELLED: "cancelled",
});

export const BOOKING_STATUSES = Object.freeze(Object.values(BOOKING_STATUS));

/** A booking in one of these states blocks a second active request. */
export const ACTIVE_BOOKING_STATUSES = Object.freeze([
  BOOKING_STATUS.REQUESTED,
  BOOKING_STATUS.ACCEPTED,
  BOOKING_STATUS.IN_PROGRESS,
]);

/** Single source of truth for allowed booking status transitions. */
export const ALLOWED_BOOKING_TRANSITIONS = Object.freeze({
  requested: ["accepted", "rejected", "cancelled"],
  accepted: ["in-progress"],
  "in-progress": ["completed"],
  completed: [],
  rejected: [],
  cancelled: [],
});

export const PAYMENT_STATUS = Object.freeze({
  UNPAID: "unpaid",
  PAID: "paid",
});

export const APPROVAL_STATUS = Object.freeze({
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
});

export const APPROVAL_STATUSES = Object.freeze(Object.values(APPROVAL_STATUS));

export const SERVICE_SORTS = Object.freeze({
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  title_asc: { title: 1 },
});

/** Escape user input before putting it inside a RegExp (prevents ReDoS/injection). */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidObjectId(value) {
  if (value instanceof ObjectId) return true;
  return typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);
}

export function toObjectId(value, field = "id") {
  if (value instanceof ObjectId) return value;
  if (!isValidObjectId(value)) {
    throw ApiError.badRequest(`Invalid ${field}`);
  }
  return new ObjectId(value);
}

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/** Shape stored in req.user for authenticated requests. */
export function toAuthUser(doc) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: normalizeEmail(doc.email),
    image: doc.image ?? "",
    role: doc.role || ROLE.CUSTOMER,
    phone: doc.phone ?? "",
    area: doc.area ?? "",
    bio: doc.bio ?? "",
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/** User representation returned by the API (no auth/session secrets). */
export function serializeUser(doc) {
  return toAuthUser(doc);
}

/** Convert Mongo documents' ObjectIds into strings for JSON responses. */
export function serializeService(doc) {
  return {
    ...doc,
    _id: doc._id.toString(),
  };
}

export function serializeBooking(doc) {
  return {
    ...doc,
    _id: doc._id.toString(),
    serviceId: doc.serviceId.toString(),
  };
}

export function serializePayment(doc) {
  return {
    ...doc,
    _id: doc._id.toString(),
    bookingId: doc.bookingId.toString(),
  };
}

export const toIso = (date) => (date instanceof Date ? date.toISOString() : date);
