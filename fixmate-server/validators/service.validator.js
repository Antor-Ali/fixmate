import { z } from "zod";
import {
  imageUrlSchema,
  moneySchema,
  multiLine,
  objectIdSchema,
  paginationSchema,
  searchSchema,
  singleLine,
} from "./common.js";

export const createServiceSchema = z
  .object({
    title: singleLine(5, 120),
    description: multiLine(20, 2000),
    category: singleLine(2, 50),
    image: imageUrlSchema,
    price: moneySchema,
  })
  .strict();

export const updateServiceSchema = z
  .object({
    title: singleLine(5, 120).optional(),
    description: multiLine(20, 2000).optional(),
    category: singleLine(2, 50).optional(),
    image: imageUrlSchema.optional(),
    price: moneySchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, "At least one service field is required");

export const serviceApprovalSchema = z
  .object({
    approvalStatus: z.enum(["approved", "rejected"], {
      error: "Approval status must be approved or rejected",
    }),
  })
  .strict();

export const serviceListQuerySchema = paginationSchema.extend({
  search: searchSchema,
  category: singleLine(2, 50).optional(),
  sort: z.enum(["newest", "oldest", "price_asc", "price_desc", "title_asc"]).default("newest"),
});

export const myServicesQuerySchema = serviceListQuerySchema.extend({
  approvalStatus: z.enum(["pending", "approved", "rejected"]).optional(),
});

export const serviceIdParamsSchema = z.object({
  id: objectIdSchema,
});
