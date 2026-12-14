import { env, isStripeWebhookConfigured } from "../config/env.js";
import { getStripe } from "../config/stripe.js";
import { ApiError } from "../utils/ApiError.js";

const truncate = (value, max) => String(value || "").slice(0, max);

/**
 * Create a Stripe Checkout Session for a completed, unpaid booking.
 * The amount always comes from the booking document, never from the client.
 */
export async function createCheckoutSessionForBooking(booking) {
  const stripe = getStripe();
  const amountInCents = Math.round(Number(booking.finalAmount) * 100);

  if (!Number.isInteger(amountInCents) || amountInCents <= 0) {
    throw ApiError.conflict("This booking does not have a valid final amount");
  }

  const bookingId = booking._id.toString();

  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: booking.customerEmail,
      client_reference_id: bookingId,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: env.stripeCurrency,
            unit_amount: amountInCents,
            product_data: {
              name: truncate(`FixMate repair: ${booking.serviceTitle}`, 120),
              description: truncate(
                `Booking ${bookingId} for ${booking.technicianName || "your technician"}`,
                200,
              ),
            },
          },
        },
      ],
      metadata: {
        bookingId,
        customerEmail: booking.customerEmail,
        technicianEmail: booking.technicianEmail,
      },
      payment_intent_data: {
        metadata: {
          bookingId,
          customerEmail: booking.customerEmail,
          technicianEmail: booking.technicianEmail,
        },
      },
      success_url: `${env.clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.clientUrl}/payment/cancel?booking_id=${bookingId}`,
    },
    {
      // Repeated clicks for the same booking state return the same session
      // instead of creating several payable sessions.
      idempotencyKey: `fixmate_checkout_${bookingId}_${amountInCents}_${new Date(
        booking.updatedAt,
      ).getTime()}`,
    },
  );

  if (!session.url) {
    throw new ApiError(502, "Stripe did not return a checkout URL");
  }

  return { id: session.id, url: session.url };
}

/**
 * Verify the Stripe signature against the exact raw request body.
 * Never trust a frontend redirect or an unsigned webhook payload.
 */
export function constructWebhookEvent(rawBody, signature) {
  if (!isStripeWebhookConfigured()) {
    throw ApiError.serviceUnavailable(
      "Stripe webhooks are not configured. Set STRIPE_WEBHOOK_SECRET on the server.",
    );
  }
  if (!Buffer.isBuffer(rawBody)) {
    throw ApiError.badRequest("Stripe webhook requires a raw request body");
  }
  if (!signature) {
    throw ApiError.badRequest("Missing Stripe signature header");
  }

  const stripe = getStripe();
  try {
    return stripe.webhooks.constructEvent(
      rawBody,
      signature,
      env.stripeWebhookSecret,
    );
  } catch {
    throw ApiError.badRequest("Invalid Stripe webhook signature");
  }
}
