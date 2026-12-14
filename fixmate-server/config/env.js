import "dotenv/config";
import { z } from "zod";

/**
 * Central environment configuration.
 *
 * Rules:
 *  - Every required value is validated once, at startup.
 *  - Missing integration keys are allowed in development/test so the rest of
 *    the API can run, but the related endpoint returns 503 until configured.
 *  - In production all integration keys are mandatory.
 *  - Error messages only mention variable NAMES, never their values.
 */

const listFromCsv = (value) =>
  (value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const urlList = z
  .string()
  .optional()
  .default("")
  .superRefine((value, ctx) => {
    for (const item of listFromCsv(value)) {
      try {
        new URL(item);
      } catch {
        ctx.addIssue({
          code: "custom",
          message: `ALLOWED_ORIGINS contains an invalid URL: ${item}`,
        });
      }
    }
  });

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    DATABASE_URL: z.string().trim().min(1).optional(),
    // Backwards-compatible alias for the starter's original variable name.
    MONGODB_URI: z.string().trim().min(1).optional(),
    DB_NAME: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{1,64}$/, "DB_NAME contains invalid characters")
      .default("fixmate"),
    CLIENT_URL: z.string().url("CLIENT_URL must be a valid URL").default("http://localhost:3000"),
    ALLOWED_ORIGINS: urlList,
    TRUST_PROXY: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),

    BETTER_AUTH_SECRET: z
      .string()
      .min(32, "BETTER_AUTH_SECRET must be at least 32 characters long"),
    BETTER_AUTH_URL: z.string().url("BETTER_AUTH_URL must be a valid URL"),

    STRIPE_SECRET_KEY: z.string().trim().optional().default(""),
    STRIPE_WEBHOOK_SECRET: z.string().trim().optional().default(""),
    STRIPE_CURRENCY: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z]{3}$/, "STRIPE_CURRENCY must be a 3-letter ISO currency code")
      .default("usd"),

    IMGBB_API_KEY: z.string().trim().optional().default(""),
    MAX_IMAGE_SIZE_MB: z.coerce.number().min(1).max(10).default(5),
  })
  .superRefine((value, ctx) => {
    if (!value.DATABASE_URL && !value.MONGODB_URI) {
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "DATABASE_URL is required (MongoDB connection string)",
      });
    }

    if (value.STRIPE_SECRET_KEY && !/^sk_(test|live)_/.test(value.STRIPE_SECRET_KEY)) {
      ctx.addIssue({
        code: "custom",
        path: ["STRIPE_SECRET_KEY"],
        message: "STRIPE_SECRET_KEY must be a Stripe secret key",
      });
    }

    if (value.STRIPE_WEBHOOK_SECRET && !value.STRIPE_WEBHOOK_SECRET.startsWith("whsec_")) {
      ctx.addIssue({
        code: "custom",
        path: ["STRIPE_WEBHOOK_SECRET"],
        message: "STRIPE_WEBHOOK_SECRET must start with whsec_",
      });
    }

    if (value.NODE_ENV === "production") {
      for (const key of ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "IMGBB_API_KEY"]) {
        if (!value[key]) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `${key} is required when NODE_ENV=production`,
          });
        }
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration -> ${details}`);
}

const raw = parsed.data;
const trimTrailingSlash = (url) => url.replace(/\/+$/, "");
const originOf = (url) => {
  try {
    return new URL(url).origin;
  } catch {
    return trimTrailingSlash(url);
  }
};

const clientUrl = trimTrailingSlash(raw.CLIENT_URL);
const betterAuthUrl = trimTrailingSlash(raw.BETTER_AUTH_URL);
const extraOrigins = listFromCsv(raw.ALLOWED_ORIGINS).map(originOf);
const clientOrigin = originOf(clientUrl);

export const env = Object.freeze({
  nodeEnv: raw.NODE_ENV,
  isProduction: raw.NODE_ENV === "production",
  isTest: raw.NODE_ENV === "test",
  port: raw.PORT,
  databaseUrl: raw.DATABASE_URL || raw.MONGODB_URI,
  dbName: raw.DB_NAME,
  clientUrl,
  clientOrigin,
  betterAuthUrl,
  betterAuthSecret: raw.BETTER_AUTH_SECRET,
  stripeSecretKey: raw.STRIPE_SECRET_KEY,
  stripeWebhookSecret: raw.STRIPE_WEBHOOK_SECRET,
  stripeCurrency: raw.STRIPE_CURRENCY,
  imgbbApiKey: raw.IMGBB_API_KEY,
  maxImageSizeMb: raw.MAX_IMAGE_SIZE_MB,
  maxImageBytes: Math.round(raw.MAX_IMAGE_SIZE_MB * 1024 * 1024),
  trustProxy: raw.TRUST_PROXY,

  // Browser origins allowed by CORS.
  corsOrigins: Object.freeze([...new Set([clientOrigin, ...extraOrigins])]),
  // Origins BetterAuth accepts for cookie/CSRF checks.
  trustedOrigins: Object.freeze([
    ...new Set([betterAuthUrl, originOf(betterAuthUrl), clientOrigin, clientUrl, ...extraOrigins]),
  ]),
});

export const isStripeConfigured = () => Boolean(env.stripeSecretKey);
export const isStripeWebhookConfigured = () => Boolean(env.stripeWebhookSecret);
export const isImgbbConfigured = () => Boolean(env.imgbbApiKey);
