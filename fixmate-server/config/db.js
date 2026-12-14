import { MongoClient } from "mongodb";
import { env } from "./env.js";

/**
 * Single shared MongoDB native driver client.
 * BetterAuth's adapter and all application controllers use this same client
 * and database, so there is only one connection pool.
 */
let client = null;
let database = null;
let transactionSupport = null;
let closing = false;

export async function connectDB() {
  if (database) return database;

  client = new MongoClient(env.databaseUrl, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10000,
  });

  client.on("close", () => {
    if (!closing) console.warn("MongoDB connection closed unexpectedly");
  });

  client.on("serverHeartbeatFailed", (event) => {
    if (!closing) {
      console.error("MongoDB heartbeat failed:", event.failure?.message || "unknown error");
    }
  });

  try {
    await client.connect();
    database = client.db(env.dbName);
    await database.command({ ping: 1 });
    console.log(`MongoDB connected (database: ${env.dbName})`);
    return database;
  } catch (error) {
    await client.close().catch(() => {});
    client = null;
    database = null;
    throw error;
  }
}

export function getClient() {
  if (!client) throw new Error("Database is not connected");
  return client;
}

export function getDB() {
  if (!database) throw new Error("Database is not connected");
  return database;
}

export function isDBConnected() {
  return Boolean(database);
}

/**
 * Transactions require a replica set or sharded cluster. Standalone servers
 * (common in local development and free-tier test setups) do not support them,
 * so we probe once on startup and choose the safe fallback path if unsupported.
 */
export async function detectTransactionSupport() {
  if (transactionSupport !== null) return transactionSupport;

  if (!client || !database) {
    transactionSupport = false;
    return transactionSupport;
  }

  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      await database.collection("__fixmate_probe").findOne({}, { session });
    });
    transactionSupport = true;
  } catch (error) {
    transactionSupport = false;
    const unsupportedCodes = new Set([20, 263, 303]);
    const message = String(error?.message || "");
    const isExpectedUnsupported =
      unsupportedCodes.has(error?.code) || /replica set|mongos|Transaction numbers/i.test(message);
    if (!isExpectedUnsupported) {
      console.warn("Could not determine transaction support; using non-transactional fallback.");
    }
  } finally {
    await session.endSession().catch(() => {});
  }

  return transactionSupport;
}

export function supportsTransactions() {
  return transactionSupport === true;
}

/**
 * Run `work(session)` inside a MongoDB transaction when the deployment
 * supports it, otherwise run the same work without a session.
 * `work` must be idempotent because MongoDB may retry it on transient errors.
 */
export async function runWithOptionalTransaction(work) {
  if (transactionSupport && client) {
    return client.withSession((session) =>
      session.withTransaction(async () => work(session)),
    );
  }
  return work(null);
}

/**
 * Create the indexes the application depends on. BetterAuth creates/ensures
 * the unique email index for the shared `users` collection as well.
 */
export async function ensureIndexes() {
  const db = getDB();
  const indexGroups = [
    [
      "users",
      [
        { key: { email: 1 }, name: "users_email_unique", unique: true },
        { key: { role: 1, createdAt: -1 }, name: "users_role_createdAt" },
      ],
    ],
    [
      "services",
      [
        { key: { approvalStatus: 1, createdAt: -1 }, name: "services_approval_createdAt" },
        {
          key: { category: 1, approvalStatus: 1, createdAt: -1 },
          name: "services_category_approval_createdAt",
        },
        { key: { technicianEmail: 1, createdAt: -1 }, name: "services_technician_createdAt" },
        { key: { approvalStatus: 1, price: 1 }, name: "services_approval_price" },
      ],
    ],
    [
      "bookings",
      [
        { key: { customerEmail: 1, createdAt: -1 }, name: "bookings_customer_createdAt" },
        {
          key: { technicianEmail: 1, status: 1, createdAt: -1 },
          name: "bookings_technician_status_createdAt",
        },
        { key: { serviceId: 1, status: 1 }, name: "bookings_service_status" },
        { key: { status: 1, createdAt: -1 }, name: "bookings_status_createdAt" },
        { key: { paymentStatus: 1, createdAt: -1 }, name: "bookings_paymentStatus_createdAt" },
        {
          // Database-level duplicate protection: at most one active request per
          // customer + service. `isActive` is true while the booking is requested,
          // accepted or in progress and flipped to false on completion, rejection
          // or cancellation, so it leaves the partial index and the customer may
          // book again. A boolean equality is supported by every MongoDB version
          // that supports partial indexes (4.4 cannot use `$in`/`$or` here).
          key: { customerEmail: 1, serviceId: 1 },
          name: "bookings_active_unique",
          unique: true,
          partialFilterExpression: { isActive: true },
        },
      ],
    ],
    [
      "payments",
      [
        { key: { stripeEventId: 1 }, name: "payments_stripeEventId_unique", unique: true },
        { key: { transactionId: 1 }, name: "payments_transactionId_unique", unique: true },
        { key: { bookingId: 1 }, name: "payments_bookingId_unique", unique: true },
        { key: { customerEmail: 1, createdAt: -1 }, name: "payments_customer_createdAt" },
        { key: { technicianEmail: 1, createdAt: -1 }, name: "payments_technician_createdAt" },
        { key: { status: 1, createdAt: -1 }, name: "payments_status_createdAt" },
      ],
    ],
  ];

  for (const [collectionName, indexes] of indexGroups) {
    try {
      await db.collection(collectionName).createIndexes(indexes);
    } catch (error) {
      // An index conflict with better-auth's own equivalent index is harmless.
      console.error(
        `Index setup warning for "${collectionName}":`,
        error?.message || error,
      );
    }
  }
}

export async function closeDB() {
  closing = true;
  transactionSupport = null;
  database = null;
  if (client) {
    const current = client;
    client = null;
    await current.close();
  }
}
