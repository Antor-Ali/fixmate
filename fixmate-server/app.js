import express from "express";
import helmet from "helmet";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { env } from "./config/env.js";
import { getAuth } from "./config/auth.js";
import { getDB, isDBConnected } from "./config/db.js";
import { ApiError } from "./utils/ApiError.js";
import { asyncHandler } from "./utils/asyncHandler.js";
import { sanitizeRequest } from "./middleware/sanitize.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { handleStripeWebhook } from "./controllers/payment.controller.js";
import userRoutes from "./routes/user.routes.js";
import serviceRoutes from "./routes/service.routes.js";
import bookingRoutes from "./routes/booking.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import adminRoutes from "./routes/admin.routes.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  if (env.trustProxy) app.set("trust proxy", 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

  // Explicit allowed-origin list (CLIENT_URL + optional ALLOWED_ORIGINS).
  app.use(
    cors({
      origin(origin, callback) {
        // Requests without an Origin header are server-to-server (curl, Stripe).
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes(origin)) return callback(null, true);
        return callback(ApiError.forbidden("Origin not allowed by CORS policy"));
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      exposedHeaders: ["set-auth-jwt"],
      maxAge: 600,
    }),
  );

  // -------------------------------------------------------------------------
  // Routes that need the raw request body MUST be registered before
  // express.json(). Stripe signs the exact bytes it sends.
  // -------------------------------------------------------------------------
  app.post(
    "/api/payments/webhook",
    express.raw({ type: "application/json", limit: "1mb" }),
    asyncHandler(handleStripeWebhook),
  );

  // BetterAuth handles /api/auth/* (sign-up, sign-in, session, token, jwks...).
  // It also reads the request stream itself, so it must precede express.json().
  // Express 5 uses "*splat" for wildcard paths.
  app.all("/api/auth/*splat", toNodeHandler(getAuth()));

  const jsonLimitMb = Math.ceil((env.maxImageBytes * 1.4) / (1024 * 1024)) + 1;
  app.use(express.json({ limit: `${jsonLimitMb}mb`, strict: true }));
  app.use(sanitizeRequest);

  // -------------------------------------------------------------------------
  // Public endpoints
  // -------------------------------------------------------------------------
  app.get("/", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome to FixMate API!",
    });
  });

  app.get(
    "/api/health",
    asyncHandler(async (_req, res) => {
      const timestamp = new Date().toISOString();
      try {
        if (!isDBConnected()) throw new Error("Database is not connected");
        const startedAt = Date.now();
        await getDB().command({ ping: 1 }, { timeoutMS: 2000 });
        return res.status(200).json({
          success: true,
          message: "FixMate server is healthy",
          database: "connected",
          databasePingMs: Date.now() - startedAt,
          uptimeSeconds: Math.round(process.uptime()),
          timestamp,
        });
      } catch {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable",
          database: "disconnected",
          timestamp,
        });
      }
    }),
  );

  // -------------------------------------------------------------------------
  // Feature routes
  // -------------------------------------------------------------------------
  app.use("/api/users", userRoutes);
  app.use("/api/services", serviceRoutes);
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/admin", adminRoutes);

  // 404 + centralized error handling (must be last).
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
