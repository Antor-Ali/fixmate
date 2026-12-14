import { z } from "zod";

/** MongoDB ObjectId as a 24-character hex string. */
export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

/** Remove control characters and collapse whitespace for single-line fields. */
export function cleanSingleLine(value) {
  return String(value)
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Remove control characters but keep line breaks for long text fields. */
export function cleanMultiLine(value) {
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim();
}

export const singleLine = (min, max) =>
  z
    .string()
    .transform(cleanSingleLine)
    .pipe(
      z
        .string()
        .min(min, `Must be at least ${min} characters`)
        .max(max, `Must be at most ${max} characters`),
    );

export const multiLine = (min, max) =>
  z
    .string()
    .transform(cleanMultiLine)
    .pipe(
      z
        .string()
        .min(min, `Must be at least ${min} characters`)
        .max(max, `Must be at most ${max} characters`),
    );

export const searchSchema = z
  .string()
  .transform(cleanSingleLine)
  .pipe(z.string().max(100, "Search text is too long"))
  .optional();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const nameSchema = singleLine(2, 80);

export const phoneSchema = z
  .string()
  .transform(cleanSingleLine)
  .pipe(
    z
      .string()
      .regex(
        /^\+?[0-9][0-9\s-]{6,19}$/,
        "Phone must contain 7-20 digits and may include spaces, + or -",
      ),
  );

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.string().email("Invalid email address").max(254));

/** HTTPS-only image URL (ImgBB returns HTTPS URLs). */
export const imageUrlSchema = z
  .string()
  .trim()
  .max(500, "Image URL is too long")
  .refine((value) => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, "Image URL must be a valid HTTPS URL");

export const optionalImageSchema = z.union([imageUrlSchema, z.literal(""), z.null()]);

export const moneySchema = z
  .number({ error: "Amount must be a number" })
  .finite("Amount must be finite")
  .positive("Amount must be greater than zero")
  .max(100000, "Amount is too large")
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
    "Amount can have at most 2 decimal places",
  );

/** Accepts ISO dates/date-times, rejects past dates and dates over a year away. */
export const preferredDateSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Preferred date is invalid")
  .transform((value) => new Date(value))
  .refine((date) => {
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);
    return date.getTime() >= startOfToday.getTime();
  }, "Preferred date cannot be in the past")
  .refine(
    (date) => date.getTime() <= Date.now() + 366 * 24 * 60 * 60 * 1000,
    "Preferred date must be within one year",
  );

export const dateSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date")
  .transform((value) => new Date(value));
