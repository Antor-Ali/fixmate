import { z } from "zod";
import { objectIdSchema, paginationSchema, searchSchema, singleLine } from "./common.js";

/**
 * Deliberately accepts ONLY bookingId. The amount, currency and payment status
 * always come from the server-stored booking, never from the browser.
 */
export const createCheckoutSessionSchema = z
  .object({
    bookingId: objectIdSchema,
  })
  .strict();

export const myPaymentsQuerySchema = paginationSchema;

export const adminPaymentsQuerySchema = paginationSchema.extend({
  status: singleLine(2, 30).optional(),
  customerEmail: singleLine(3, 254).optional(),
  technicianEmail: singleLine(3, 254).optional(),
  bookingId: objectIdSchema.optional(),
  search: searchSchema,
});
