import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Centralized error handler. Only operational (ApiError) messages are exposed;
 * unexpected errors return a generic message and are logged server-side.
 */
export function errorHandler(error, req, res, _next) {
  let statusCode = 500;
  let message = "Internal server error";
  let errors;

  if (error instanceof ApiError) {
    statusCode = error.statusCode;
    message = error.message;
    errors = error.errors;
  } else if (error?.code === 11000) {
    statusCode = 409;
    const keyPattern = error.keyPattern || {};
    if (keyPattern.email) {
      message = "An account with this email already exists";
    } else if (keyPattern.customerEmail && keyPattern.serviceId) {
      message = "You already have an active request for this service";
    } else if (keyPattern.stripeEventId || keyPattern.transactionId || keyPattern.bookingId) {
      message = "This payment has already been recorded";
    } else {
      message = "Duplicate record";
    }
  } else if (error?.name === "MulterError") {
    statusCode = 400;
    message =
      error.code === "LIMIT_FILE_SIZE"
        ? `Image is too large. Maximum size is ${env.maxImageSizeMb} MB`
        : "Invalid image upload";
  } else if (error?.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body is too large";
  } else if (
    error?.type === "entity.parse.failed" ||
    (error instanceof SyntaxError && error?.status === 400 && "body" in error)
  ) {
    statusCode = 400;
    message = "Malformed JSON request body";
  } else if (typeof error?.type === "string" && error.type.startsWith("Stripe")) {
    statusCode = 502;
    message = "Payment provider error";
  }

  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, error);
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
}
