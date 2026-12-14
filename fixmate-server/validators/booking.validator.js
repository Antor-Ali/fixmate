import { z } from "zod";
import {
  moneySchema,
  multiLine,
  objectIdSchema,
  paginationSchema,
  phoneSchema,
  preferredDateSchema,
  singleLine,
} from "./common.js";

export const createBookingSchema = z
  .object({
    serviceId: objectIdSchema,
    phone: phoneSchema,
    address: singleLine(10, 500),
    preferredDate: preferredDateSchema,
    problemDescription: multiLine(10, 1000),
  })
  .strict();

export const bookingStatusUpdateSchema = z
  .object({
    status: z.enum(["accepted", "rejected", "in-progress", "completed"], {
      error: "Invalid booking status",
    }),
    finalAmount: moneySchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.status === "completed" && data.finalAmount === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["finalAmount"],
        message: "finalAmount greater than zero is required when completing a booking",
      });
    }
    if (data.status !== "completed" && data.finalAmount !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["finalAmount"],
        message: "finalAmount can only be set when completing a booking",
      });
    }
  });

export const bookingListQuerySchema = paginationSchema.extend({
  status: z
    .enum(["requested", "accepted", "in-progress", "completed", "rejected", "cancelled"])
    .optional(),
});

export const bookingIdParamsSchema = z.object({
  id: objectIdSchema,
});
