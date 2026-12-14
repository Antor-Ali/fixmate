import { getDB } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { buildPagination, sendList, sendSuccess } from "../utils/response.js";
import {
  ACTIVE_BOOKING_STATUSES,
  ALLOWED_BOOKING_TRANSITIONS,
  BOOKING_STATUS,
  normalizeEmail,
  serializeBooking,
  toObjectId,
} from "../utils/helpers.js";

const bookings = () => getDB().collection("bookings");
const services = () => getDB().collection("services");

/**
 * Customers create repair requests. Technician/customer identity, service
 * snapshot and initial status are always server-controlled.
 */
export const createBooking = asyncHandler(async (req, res) => {
  const { serviceId, phone, address, preferredDate, problemDescription } = req.body;
  const serviceObjectId = toObjectId(serviceId, "service id");
  const customerEmail = normalizeEmail(req.user.email);

  const service = await services().findOne({
    _id: serviceObjectId,
    approvalStatus: "approved",
  });
  if (!service) {
    throw ApiError.notFound("Service not found or not approved for booking");
  }

  if (normalizeEmail(service.technicianEmail) === customerEmail) {
    throw ApiError.badRequest("You cannot book your own service");
  }

  // Friendly pre-check; the unique partial index is the real race-condition guard.
  const active = await bookings().findOne({
    customerEmail,
    serviceId: serviceObjectId,
    status: { $in: [...ACTIVE_BOOKING_STATUSES] },
  });
  if (active) {
    throw ApiError.conflict("You already have an active request for this service");
  }

  const now = new Date();
  const doc = {
    serviceId: serviceObjectId,
    serviceTitle: service.title,
    serviceImage: service.image,
    customerName: req.user.name,
    customerEmail,
    technicianName: service.technicianName,
    technicianEmail: normalizeEmail(service.technicianEmail),
    phone,
    address,
    preferredDate,
    problemDescription,
    status: BOOKING_STATUS.REQUESTED,
    // Drives the unique partial index that blocks duplicate active requests.
    isActive: true,
    paymentStatus: "unpaid",
    finalAmount: null,
    createdAt: now,
    updatedAt: now,
  };

  let result;
  try {
    result = await bookings().insertOne(doc);
  } catch (error) {
    if (error?.code === 11000) {
      throw ApiError.conflict("You already have an active request for this service");
    }
    throw error;
  }

  return sendSuccess(res, serializeBooking({ ...doc, _id: result.insertedId }), {
    status: 201,
    message: "Repair request submitted successfully",
  });
});

export const listMyBookings = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.validated.query;
  const filter = { customerEmail: normalizeEmail(req.user.email) };
  if (status) filter.status = status;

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

export const listTechnicianRequests = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.validated.query;
  const filter = { technicianEmail: normalizeEmail(req.user.email) };
  if (status) filter.status = status;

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

export const getBookingById = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const booking = await bookings().findOne({ _id: toObjectId(id, "booking id") });
  if (!booking) throw ApiError.notFound("Booking not found");

  const email = normalizeEmail(req.user.email);
  const isAdmin = req.user.role === "admin";
  const isCustomer = normalizeEmail(booking.customerEmail) === email;
  const isTechnician = normalizeEmail(booking.technicianEmail) === email;

  if (!isAdmin && !isCustomer && !isTechnician) {
    throw ApiError.forbidden("You do not have access to this booking");
  }

  return sendSuccess(res, serializeBooking(booking));
});

/**
 * Technician status transitions:
 *   requested -> accepted | rejected
 *   accepted  -> in-progress
 *   in-progress -> completed (requires finalAmount > 0)
 *
 * The conditional update includes the expected current status, so two
 * technicians/devices cannot apply conflicting transitions at the same time.
 */
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const { status: nextStatus, finalAmount } = req.body;
  const bookingId = toObjectId(id, "booking id");
  const email = normalizeEmail(req.user.email);

  const booking = await bookings().findOne({ _id: bookingId });
  if (!booking) throw ApiError.notFound("Booking not found");
  if (normalizeEmail(booking.technicianEmail) !== email) {
    throw ApiError.forbidden("You can only manage bookings assigned to you");
  }

  const allowed = ALLOWED_BOOKING_TRANSITIONS[booking.status] || [];
  if (!allowed.includes(nextStatus) || nextStatus === BOOKING_STATUS.CANCELLED) {
    throw ApiError.conflict(
      `Cannot change booking status from "${booking.status}" to "${nextStatus}"`,
    );
  }

  const set = {
    status: nextStatus,
    isActive: ACTIVE_BOOKING_STATUSES.includes(nextStatus),
    updatedAt: new Date(),
  };
  if (nextStatus === BOOKING_STATUS.COMPLETED) {
    set.finalAmount = finalAmount;
  }

  const updated = await bookings().findOneAndUpdate(
    {
      _id: bookingId,
      technicianEmail: email,
      status: booking.status,
      paymentStatus: "unpaid",
    },
    { $set: set },
    { returnDocument: "after" },
  );

  if (!updated) {
    const latest = await bookings().findOne({ _id: bookingId });
    if (!latest) throw ApiError.notFound("Booking not found");
    throw ApiError.conflict(
      "Booking status changed while you were updating it. Refresh and try again.",
    );
  }

  return sendSuccess(res, serializeBooking(updated), {
    message: `Booking status updated to ${nextStatus}`,
  });
});

/** Customers may cancel only while the request is still "requested". */
export const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const bookingId = toObjectId(id, "booking id");
  const email = normalizeEmail(req.user.email);

  const booking = await bookings().findOne({ _id: bookingId });
  if (!booking) throw ApiError.notFound("Booking not found");
  if (normalizeEmail(booking.customerEmail) !== email) {
    throw ApiError.forbidden("You can only cancel your own bookings");
  }

  const updated = await bookings().findOneAndUpdate(
    { _id: bookingId, customerEmail: email, status: BOOKING_STATUS.REQUESTED },
    {
      $set: {
        status: BOOKING_STATUS.CANCELLED,
        isActive: false,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw ApiError.conflict("Only bookings with requested status can be cancelled");
  }

  return sendSuccess(res, serializeBooking(updated), {
    message: "Booking cancelled successfully",
  });
});
