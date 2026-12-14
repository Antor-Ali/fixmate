import { getDB, runWithOptionalTransaction } from "../config/db.js";
import { env } from "../config/env.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { buildPagination, sendList, sendSuccess } from "../utils/response.js";
import {
  normalizeEmail,
  roundMoney,
  serializePayment,
  toObjectId,
} from "../utils/helpers.js";
import {
  constructWebhookEvent,
  createCheckoutSessionForBooking,
} from "../services/stripe.service.js";

const payments = () => getDB().collection("payments");
const bookings = () => getDB().collection("bookings");

const CHECKOUT_EVENTS = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
]);

/**
 * Create a Stripe Checkout Session.
 * The request body contains only bookingId; the amount is read from the
 * server-stored booking.finalAmount.
 */
export const createCheckoutSession = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;
  const bookingObjectId = toObjectId(bookingId, "booking id");
  const customerEmail = normalizeEmail(req.user.email);

  const booking = await bookings().findOne({ _id: bookingObjectId });
  if (!booking) throw ApiError.notFound("Booking not found");

  if (normalizeEmail(booking.customerEmail) !== customerEmail) {
    throw ApiError.forbidden("Only the booking's customer can pay for it");
  }
  if (booking.status !== "completed") {
    throw ApiError.conflict("Payment is available only after the repair is completed");
  }
  if (booking.paymentStatus === "paid") {
    throw ApiError.conflict("This booking has already been paid");
  }
  if (!(Number(booking.finalAmount) > 0)) {
    throw ApiError.conflict("This booking does not have a valid final amount");
  }

  const existingPayment = await payments().findOne({ bookingId: bookingObjectId });
  if (existingPayment) {
    throw ApiError.conflict("A payment record already exists for this booking");
  }

  const session = await createCheckoutSessionForBooking(booking);

  return sendSuccess(
    res,
    { sessionId: session.id, url: session.url },
    { status: 201, message: "Checkout session created" },
  );
});

async function markBookingPaid(bookingObjectId) {
  await bookings().updateOne(
    { _id: bookingObjectId, paymentStatus: "unpaid" },
    { $set: { paymentStatus: "paid", updatedAt: new Date() } },
  );
}

/**
 * Persist a successful Checkout payment exactly once.
 *
 * Idempotency layers:
 *   - unique payments.stripeEventId
 *   - unique payments.transactionId
 *   - unique payments.bookingId (one successful payment per booking)
 *   - transactional write when the MongoDB deployment supports transactions
 *
 * Stripe may retry webhooks; duplicate deliveries therefore produce exactly
 * one payment record and a paid booking.
 */
async function recordCheckoutPayment(event, session) {
  if (!session || session.mode !== "payment") {
    throw ApiError.badRequest("Unsupported Stripe checkout session");
  }
  if (session.payment_status !== "paid") {
    throw ApiError.badRequest("Stripe checkout session is not paid");
  }

  const bookingIdValue = session.metadata?.bookingId;
  const bookingObjectId = toObjectId(bookingIdValue, "booking id");

  const booking = await bookings().findOne({ _id: bookingObjectId });
  if (!booking) {
    throw ApiError.notFound("Booking referenced by the Stripe session was not found");
  }

  const expectedAmount = Math.round(Number(booking.finalAmount) * 100);
  if (
    !Number.isInteger(session.amount_total) ||
    session.amount_total !== expectedAmount ||
    String(session.currency || "").toLowerCase() !== env.stripeCurrency
  ) {
    throw ApiError.badRequest(
      "Stripe payment amount or currency does not match the booking",
    );
  }

  // Replay of the exact same event, or the same payment intent/session, or a
  // second successful session for the same booking.
  const existing = await payments().findOne({
    $or: [
      { stripeEventId: event.id },
      {
        transactionId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.id,
      },
      { bookingId: bookingObjectId },
    ],
  });
  if (existing) {
    await markBookingPaid(bookingObjectId);
    return { duplicate: true };
  }

  const transactionId =
    typeof session.payment_intent === "string" ? session.payment_intent : session.id;

  const paymentDoc = {
    bookingId: bookingObjectId,
    customerEmail: normalizeEmail(booking.customerEmail),
    technicianEmail: normalizeEmail(booking.technicianEmail),
    transactionId,
    amount: roundMoney(session.amount_total / 100),
    currency: String(session.currency || env.stripeCurrency).toLowerCase(),
    status: "succeeded",
    paymentMethod: session.payment_method_types?.[0] || "card",
    stripeEventId: event.id,
    createdAt: new Date(),
  };

  try {
    await runWithOptionalTransaction(async (mongoSession) => {
      await payments().updateOne(
        { stripeEventId: event.id },
        { $setOnInsert: paymentDoc },
        { upsert: true, session: mongoSession },
      );
      await bookings().updateOne(
        { _id: bookingObjectId, paymentStatus: "unpaid" },
        { $set: { paymentStatus: "paid", updatedAt: new Date() } },
        { session: mongoSession },
      );
    });
  } catch (error) {
    if (error?.code === 11000) {
      // A concurrent duplicate delivery won the insert race. Confirm a record
      // exists and make sure the booking is paid, then acknowledge.
      const duplicate = await payments().findOne({
        $or: [
          { stripeEventId: event.id },
          { transactionId },
          { bookingId: bookingObjectId },
        ],
      });
      if (duplicate) {
        await markBookingPaid(bookingObjectId);
        return { duplicate: true };
      }
    }
    throw error;
  }

  return { duplicate: false };
}

/**
 * Stripe webhook. This route is registered before express.json() and receives
 * the raw Buffer required for signature verification.
 */
export const handleStripeWebhook = asyncHandler(async (req, res) => {
  const event = constructWebhookEvent(
    req.body,
    req.get("stripe-signature"),
  );

  if (!CHECKOUT_EVENTS.has(event.type)) {
    return res.status(200).json({ received: true, ignored: true });
  }

  const session = event.data?.object;
  if (
    event.type === "checkout.session.completed" &&
    session?.payment_status !== "paid"
  ) {
    // Async payment methods send checkout.session.async_payment_succeeded
    // later. Never mark a booking paid from an incomplete session.
    return res.status(200).json({ received: true, pending: true });
  }

  const result = await recordCheckoutPayment(event, session);
  return res.status(200).json({ received: true, duplicate: result.duplicate });
});

export const listMyPayments = asyncHandler(async (req, res) => {
  const { page, limit } = req.validated.query;
  const filter = {};

  if (req.user.role === "customer") {
    filter.customerEmail = normalizeEmail(req.user.email);
  } else if (req.user.role === "technician") {
    filter.technicianEmail = normalizeEmail(req.user.email);
  }
  // Admin sees all payments (the dedicated admin endpoint applies filters).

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
