import Stripe from "stripe";
import { env, isStripeConfigured } from "./env.js";
import { ApiError } from "../utils/ApiError.js";

let stripeClient = null;

/** Lazily create the Stripe client so the API can start without payment keys. */
export function getStripe() {
  if (!isStripeConfigured()) {
    throw ApiError.serviceUnavailable(
      "Payments are not configured. Set STRIPE_SECRET_KEY on the server.",
    );
  }
  if (!stripeClient) {
    stripeClient = new Stripe(env.stripeSecretKey, {
      maxNetworkRetries: 2,
      timeout: 20000,
      appInfo: { name: "FixMate", version: "1.0.0" },
    });
  }
  return stripeClient;
}
