import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { APIError } from "better-auth/api";
import { env } from "./env.js";
import { getClient, getDB } from "./db.js";
import {
  authProfileFieldsSchema,
  signupProfileSchema,
} from "../validators/user.validator.js";
import { normalizeEmail } from "../utils/helpers.js";

let authInstance = null;

/**
 * BetterAuth owns authentication (passwords, sessions, accounts, verification).
 * Its `users` collection is the same application `users` collection because we
 * enable `usePlural`; this keeps one user identity for auth + business data.
 *
 * The JWT plugin issues short-lived, JWKS-signed tokens for cross-origin API
 * clients. No second password store and no manually shared JWT secret exist.
 */
export function initAuth({ withTransactions = false } = {}) {
  if (authInstance) return authInstance;

  const db = getDB();
  const client = getClient();

  authInstance = betterAuth({
    appName: "FixMate",
    baseURL: env.betterAuthUrl,
    secret: env.betterAuthSecret,
    trustedOrigins: [...env.trustedOrigins],

    database: mongodbAdapter(db, {
      usePlural: true,
      // Passing the client enables BetterAuth's internal transactions.
      // On a standalone MongoDB server this must stay off.
      ...(withTransactions ? { client } : {}),
    }),

    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      requireEmailVerification: false,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },

    // BetterAuth's built-in limiter protects sign-in/sign-up in real
    // environments. It is disabled only for the automated test suite.
    rateLimit: {
      enabled: !env.isTest,
    },

    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // refresh once per day
    },

    user: {
      additionalFields: {
        role: {
          type: ["customer", "technician", "admin"],
          required: false,
          defaultValue: "customer",
          input: true, // validated below; admin is rejected on sign-up
        },
        phone: { type: "string", required: false, defaultValue: "", input: true },
        area: { type: "string", required: false, defaultValue: "", input: true },
        bio: { type: "string", required: false, defaultValue: "", input: true },
      },
    },

    advanced: {
      defaultCookieAttributes: env.isProduction
        ? { httpOnly: true, secure: true, sameSite: "none" }
        : { httpOnly: true, secure: false, sameSite: "lax" },
    },

    plugins: [
      jwt({
        jwt: {
          expirationTime: "15m",
          definePayload: ({ user }) => ({
            id: user.id,
            email: user.email,
            role: user.role || "customer",
            name: user.name,
          }),
        },
      }),
    ],

    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            // Never allow public admin registration.
            const profile = signupProfileSchema.safeParse({
              role: user.role,
              phone: user.phone,
              area: user.area,
              bio: user.bio,
            });

            if (!profile.success) {
              throw new APIError("BAD_REQUEST", {
                message:
                  profile.error.issues[0]?.message ||
                  "Role must be customer or technician",
              });
            }

            return {
              data: {
                ...user,
                email: normalizeEmail(user.email),
                role: profile.data.role,
                phone: profile.data.phone ?? "",
                area: profile.data.area ?? "",
                bio: profile.data.bio ?? "",
              },
            };
          },
        },
        update: {
          before: async (data) => {
            // Role changes are admin-only and happen through
            // PATCH /api/users/:id/role. Email is the ownership key for
            // services/bookings/payments, and emailVerified is controlled by
            // the verification flow, so reject any BetterAuth update that tries
            // to touch them. (Update hooks MERGE returned data into the
            // original payload, so omitting a field would NOT protect it.)
            const forbidden = ["role", "email", "emailVerified"].filter((key) =>
              Object.prototype.hasOwnProperty.call(data || {}, key),
            );
            if (forbidden.length > 0) {
              throw new APIError("BAD_REQUEST", {
                message:
                  forbidden.includes("role")
                    ? "Role cannot be changed through the profile endpoint"
                    : "Email cannot be updated here",
              });
            }

            const profile = authProfileFieldsSchema.safeParse(data || {});
            if (!profile.success) {
              throw new APIError("BAD_REQUEST", {
                message:
                  profile.error.issues[0]?.message || "Invalid profile fields",
              });
            }

            return {
              data: {
                ...(profile.data.phone !== undefined && { phone: profile.data.phone }),
                ...(profile.data.area !== undefined && { area: profile.data.area }),
                ...(profile.data.bio !== undefined && { bio: profile.data.bio }),
              },
            };
          },
        },
      },
    },
  });

  return authInstance;
}

export function getAuth() {
  if (!authInstance) {
    throw new Error("BetterAuth has not been initialized. Connect the database first.");
  }
  return authInstance;
}
