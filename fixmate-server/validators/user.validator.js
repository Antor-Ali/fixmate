import { z } from "zod";
import {
  multiLine,
  nameSchema,
  objectIdSchema,
  optionalImageSchema,
  paginationSchema,
  phoneSchema,
  searchSchema,
  singleLine,
} from "./common.js";

/**
 * Fields a user is allowed to change on their own profile.
 * `role` and `email` are intentionally NOT accepted: role changes are
 * admin-only, and email changes would break the email-based ownership links
 * used by services, bookings and payments.
 */
export const updateProfileSchema = z
  .object({
    name: nameSchema.optional(),
    image: optionalImageSchema.optional(),
    phone: z.union([phoneSchema, z.literal("")]).optional(),
    area: z.union([singleLine(2, 100), z.literal("")]).optional(),
    bio: z.union([multiLine(0, 500), z.literal("")]).optional(),
  })
  .strict("Only name, image, phone, area and bio can be updated")
  .refine((data) => Object.keys(data).length > 0, "At least one profile field is required");

export const updateUserRoleSchema = z
  .object({
    role: z.enum(["customer", "technician", "admin"], {
      error: "Role must be customer, technician or admin",
    }),
  })
  .strict();

export const listUsersQuerySchema = paginationSchema.extend({
  role: z.enum(["customer", "technician", "admin"]).optional(),
  search: searchSchema,
});

export const userIdParamsSchema = z.object({
  id: objectIdSchema,
});

/**
 * Used by the BetterAuth database hook during sign-up. Admin registration is
 * rejected; the default role is customer.
 */
export const signupRoleSchema = z.object({
  role: z.enum(["customer", "technician"]).default("customer"),
});

export const signupProfileSchema = z.object({
  role: z.enum(["customer", "technician"]).default("customer"),
  phone: z.union([phoneSchema, z.literal("")]).optional(),
  area: z.union([singleLine(2, 100), z.literal("")]).optional(),
  bio: z.union([multiLine(0, 500), z.literal("")]).optional(),
});

/** Sanitize optional profile fields arriving through BetterAuth's update API. */
export const authProfileFieldsSchema = z.object({
  phone: z.union([phoneSchema, z.literal("")]).optional(),
  area: z.union([singleLine(2, 100), z.literal("")]).optional(),
  bio: z.union([multiLine(0, 500), z.literal("")]).optional(),
});
