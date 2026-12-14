import { getDB } from "../config/db.js";
import { env } from "../config/env.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { buildPagination, sendList, sendSuccess } from "../utils/response.js";
import {
  escapeRegex,
  normalizeEmail,
  serializeBooking,
  serializePayment,
  serializeService,
  SERVICE_SORTS,
  toObjectId,
} from "../utils/helpers.js";

const users = () => getDB().collection("users");
const services = () => getDB().collection("services");
const bookings = () => getDB().collection("bookings");
const payments = () => getDB().collection("payments");

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const bookingsCollection = bookings();

  const [
    totalUsers,
    totalTechnicians,
    totalCustomers,
    totalAdmins,
    totalServices,
    pendingServices,
    totalBookings,
    completedBookings,
    revenueResult,
  ] = await Promise.all([
    users().countDocuments({}),
    users().countDocuments({ role: "technician" }),
    users().countDocuments({ role: "customer" }),
    users().countDocuments({ role: "admin" }),
    services().countDocuments({}),
    services().countDocuments({ approvalStatus: "pending" }),
    bookingsCollection.countDocuments({}),
    bookingsCollection.countDocuments({ status: "completed" }),
    payments()
      .aggregate([
        { $match: { status: "succeeded" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ])
      .toArray(),
  ]);

  const totalPaidRevenue =
    Math.round(((revenueResult[0]?.total || 0) + Number.EPSILON) * 100) / 100;

  return sendSuccess(res, {
    totalUsers,
    totalTechnicians,
    totalCustomers,
    totalAdmins,
    totalServices,
    pendingServices,
    totalBookings,
    completedBookings,
    totalPaidRevenue,
    currency: env.stripeCurrency,
  });
});

export const listAllServices = asyncHandler(async (req, res) => {
  const { page, limit, approvalStatus, category, search, sort } =
    req.validated.query;

  const filter = {};
  if (approvalStatus) filter.approvalStatus = approvalStatus;
  if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { title: regex },
      { description: regex },
      { category: regex },
      { technicianName: regex },
      { technicianEmail: regex },
    ];
  }

  const total = await services().countDocuments(filter);
  const docs = await services()
    .find(filter)
    .sort(SERVICE_SORTS[sort])
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray();

  return sendList(
    res,
    docs.map(serializeService),
    buildPagination(page, limit, total),
  );
});

export const listAllBookings = asyncHandler(async (req, res) => {
  const { page, limit, status, paymentStatus, search } = req.validated.query;

  const filter = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { customerEmail: regex },
      { technicianEmail: regex },
      { serviceTitle: regex },
      { customerName: regex },
      { technicianName: regex },
    ];
  }

  const total = await bookings().countDocuments(filter);
  const docs = await bookings()
    .find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray();

  return sendList(
    res,
    docs.map(serializeBooking),
    buildPagination(page, limit, total),
  );
});

export const listAllPayments = asyncHandler(async (req, res) => {
  const { page, limit, status, customerEmail, technicianEmail, bookingId } =
    req.validated.query;

  const filter = {};
  if (status) filter.status = status;
  if (customerEmail) {
    filter.customerEmail = new RegExp(
      `^${escapeRegex(normalizeEmail(customerEmail))}$`,
      "i",
    );
  }
  if (technicianEmail) {
    filter.technicianEmail = new RegExp(
      `^${escapeRegex(normalizeEmail(technicianEmail))}$`,
      "i",
    );
  }
  if (bookingId) filter.bookingId = toObjectId(bookingId, "booking id");

  const total = await payments().countDocuments(filter);
  const docs = await payments()
    .find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray();

  return sendList(
    res,
    docs.map(serializePayment),
    buildPagination(page, limit, total),
  );
});
