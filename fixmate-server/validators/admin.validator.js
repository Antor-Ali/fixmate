import { z } from "zod";
import { paginationSchema, searchSchema, singleLine } from "./common.js";

export const adminServicesQuerySchema = paginationSchema.extend({
  approvalStatus: z.enum(["pending", "approved", "rejected"]).optional(),
  category: singleLine(2, 50).optional(),
  search: searchSchema,
  sort: z.enum(["newest", "oldest", "price_asc", "price_desc", "title_asc"]).default("newest"),
});

export const adminBookingsQuerySchema = paginationSchema.extend({
  status: z
    .enum(["requested", "accepted", "in-progress", "completed", "rejected", "cancelled"])
    .optional(),
  paymentStatus: z.enum(["unpaid", "paid"]).optional(),
  search: searchSchema,
});

export const adminUsersQuerySchema = paginationSchema.extend({
  role: z.enum(["customer", "technician", "admin"]).optional(),
  search: searchSchema,
});
