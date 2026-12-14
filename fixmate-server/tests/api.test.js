import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { ObjectId } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";

/**
 * Environment must be ready before any application module is imported,
 * because config/env.js validates it at import time.
 */
process.env.NODE_ENV = "test";
process.env.PORT = "5001";
process.env.DB_NAME = "fixmate_test";
process.env.DATABASE_URL = "mongodb://127.0.0.1:27017/fixmate_test";
process.env.CLIENT_URL = "http://localhost:3000";
process.env.BETTER_AUTH_URL = "http://localhost:5000";
process.env.BETTER_AUTH_SECRET = "test-only-secret-that-is-at-least-32-characters-long";
process.env.STRIPE_SECRET_KEY = "sk_test_fixmate_dummy_key";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_fixmate_test_secret";
process.env.STRIPE_CURRENCY = "usd";
process.env.IMGBB_API_KEY = "test-imgbb-key";

// The Stripe Checkout API call is mocked; webhook signature verification,
// webhook persistence, and all authorization remain the real implementation.
const stripeMocks = vi.hoisted(() => ({
  createCheckoutSessionForBooking: vi.fn(),
}));

vi.mock("../services/stripe.service.js", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    createCheckoutSessionForBooking: stripeMocks.createCheckoutSessionForBooking,
  };
});

const CLIENT_ORIGIN = "http://localhost:3000";
const PASSWORD = "Password123!";
const PNG_DATA_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2n1cAAAAASUVORK5CYII=";

const ACCOUNTS = {
  customer: { name: "Customer One", email: "customer@example.com" },
  otherCustomer: { name: "Customer Two", email: "customer2@example.com" },
  technician: { name: "Technician One", email: "tech1@example.com" },
  otherTechnician: { name: "Technician Two", email: "tech2@example.com" },
  admin: { name: "Admin User", email: "admin@example.com" },
};

let mongod;
let app;
let db;
let serverModule;
let stripe;
let connected = false;

const agents = {};
const users = {};
const state = {};

const authRequest = (req) => req.set("Origin", CLIENT_ORIGIN);

async function signUp(agent, { name, email, role }) {
  const body = { name, email, password: PASSWORD };
  if (role) body.role = role;
  return authRequest(agent.post("/api/auth/sign-up/email")).send(body);
}

async function createAgent(account, role) {
  const agent = request.agent(app);
  const res = await signUp(agent, { ...account, role });
  if (res.status !== 200) {
    throw new Error(
      `Sign-up failed for ${account.email}: ${res.status} ${JSON.stringify(res.body)}`,
    );
  }
  return { agent, user: res.body.user };
}

function validService(overrides = {}) {
  return {
    title: "Split AC Repair and Gas Refill",
    description:
      "Complete diagnosis, compressor check, coil cleaning and refrigerant refill for split air conditioners.",
    category: "Air Conditioner",
    image: "https://i.ibb.co/test/ac-repair.jpg",
    price: 49.99,
    ...overrides,
  };
}

function validBooking(serviceId, overrides = {}) {
  return {
    serviceId,
    phone: "+8801712345678",
    address: "House 12, Road 5, Dhanmondi, Dhaka 1205",
    preferredDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    problemDescription: "The AC turns on but does not cool the room and makes a rattling noise.",
    ...overrides,
  };
}

async function promoteToAdmin(email) {
  await db.collection("users").updateOne({ email }, { $set: { role: "admin" } });
}

async function signedWebhook(event) {
  const payload = JSON.stringify(event);
  const signature = await stripe.webhooks.generateTestHeaderString({
    payload,
    secret: process.env.STRIPE_WEBHOOK_SECRET,
  });
  return request(app)
    .post("/api/payments/webhook")
    .set("Content-Type", "application/json")
    .set("stripe-signature", signature)
    .send(payload);
}

function checkoutEvent({
  eventId,
  eventType = "checkout.session.completed",
  bookingId,
  amountTotal,
  currency = "usd",
  paymentIntent,
  paymentStatus = "paid",
  sessionId = `cs_test_${Math.random().toString(36).slice(2)}`,
}) {
  return {
    id: eventId,
    object: "event",
    api_version: "2024-06-20",
    created: Math.floor(Date.now() / 1000),
    type: eventType,
    data: {
      object: {
        id: sessionId,
        object: "checkout.session",
        mode: "payment",
        payment_status: paymentStatus,
        status: "complete",
        amount_total: amountTotal,
        currency,
        payment_intent: paymentIntent,
        payment_method_types: ["card"],
        metadata: { bookingId },
      },
    },
  };
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create({
    binary: { version: "4.4.29" },
  });
  process.env.DATABASE_URL = mongod.getUri("fixmate_test");

  const dbModule = await import("../config/db.js");
  await dbModule.connectDB();
  connected = true;
  await dbModule.ensureIndexes();
  const withTransactions = await dbModule.detectTransactionSupport();

  const authModule = await import("../config/auth.js");
  authModule.initAuth({ withTransactions });

  const { createApp } = await import("../app.js");
  app = createApp();
  db = dbModule.getDB();
  serverModule = await import("../server.js");

  const stripeModule = await import("../config/stripe.js");
  stripe = stripeModule.getStripe();

  stripeMocks.createCheckoutSessionForBooking.mockImplementation(async (booking) => ({
    id: "cs_test_mock_session",
    url: `https://checkout.stripe.com/c/pay/cs_test_mock_${booking._id}`,
  }));

  // Accounts are created through the real BetterAuth HTTP endpoints.
  for (const [key, account, role] of [
    ["customer", ACCOUNTS.customer, undefined],
    ["otherCustomer", ACCOUNTS.otherCustomer, undefined],
    ["technician", ACCOUNTS.technician, "technician"],
    ["otherTechnician", ACCOUNTS.otherTechnician, "technician"],
    ["admin", ACCOUNTS.admin, undefined],
  ]) {
    const created = await createAgent(account, role);
    agents[key] = created.agent;
    users[key] = created.user;
  }

  await promoteToAdmin(ACCOUNTS.admin.email);
}, 10 * 60 * 1000);

afterAll(async () => {
  try {
    if (serverModule && connected) {
      await serverModule.shutdown(null, "AFTER_ALL", { exit: false }).catch(() => {});
    }
  } finally {
    if (mongod) await mongod.stop();
  }
});

describe("Server basics", () => {
  it("GET / returns the required welcome response", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, message: "Welcome to FixMate API!" });
  });

  it("GET /api/health pings MongoDB and reports connected", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database).toBe("connected");
    expect(typeof res.body.timestamp).toBe("string");
    expect(JSON.stringify(res.body)).not.toContain("mongodb://");
  });

  it("sets security headers and does not expose x-powered-by", async () => {
    const res = await request(app).get("/");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("returns JSON 404 for unknown routes", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("was not found");
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await request(app)
      .post("/api/services")
      .set("Content-Type", "application/json")
      .send('{"title": broken');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Malformed JSON request body");
  });
});

describe("Authentication and user profile", () => {
  it("registers customers with the default customer role", async () => {
    expect(users.customer.role).toBe("customer");
    expect(users.customer.email).toBe(ACCOUNTS.customer.email);
    expect(users.technician.role).toBe("technician");
    expect(users.admin.role).toBe("customer"); // promoted only by DB setup

    const me = await agents.customer.get("/api/users/me");
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(ACCOUNTS.customer.email);
    expect(me.body.data.role).toBe("customer");
    expect(me.body.data.id).toBe(users.customer.id);
  });

  it("never stores passwords in the application users collection", async () => {
    const userDoc = await db.collection("users").findOne({ email: ACCOUNTS.customer.email });
    expect(userDoc).toBeTruthy();
    expect(userDoc.password).toBeUndefined();
    expect(userDoc.passwordHash).toBeUndefined();

    const accountDoc = await db.collection("accounts").findOne({ userId: userDoc._id });
    expect(accountDoc).toBeTruthy();
    expect(accountDoc.password).toBeTruthy();
  });

  it("uses the shared plural users collection and separate auth infrastructure collections", async () => {
    const names = (await db.listCollections().toArray()).map((c) => c.name);
    expect(names).toContain("users");
    expect(names).not.toContain("user");
    expect(names).toContain("accounts");
    expect(names).toContain("sessions");
  });

  it("rejects duplicate email registration", async () => {
    const res = await signUp(request(app), { ...ACCOUNTS.customer });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });

  it("rejects public admin registration and creates no user", async () => {
    const email = "wannabe-admin@example.com";
    const res = await signUp(request(app), {
      name: "Wannabe Admin",
      email,
      role: "admin",
    });
    expect(res.status).toBe(400);
    expect(await db.collection("users").findOne({ email })).toBeNull();
  });

  it("rejects invalid credentials", async () => {
    const res = await authRequest(request(app).post("/api/auth/sign-in/email")).send({
      email: ACCOUNTS.customer.email,
      password: "WrongPassword123!",
    });
    expect(res.status).toBe(401);
  });

  it("rejects unauthenticated access to private routes", async () => {
    const res = await request(app).get("/api/users/me");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ success: false, message: "Authentication required" });
  });

  it("lets a user read and update only their own profile fields", async () => {
    const update = await agents.customer.patch("/api/users/me").send({
      name: "Customer Updated",
      phone: "+8801811111111",
      area: "Dhanmondi, Dhaka",
      bio: "Prefers evening service visits.",
    });
    expect(update.status).toBe(200);
    expect(update.body.data.name).toBe("Customer Updated");
    expect(update.body.data.phone).toBe("+8801811111111");

    const me = await agents.customer.get("/api/users/me");
    expect(me.body.data.area).toBe("Dhanmondi, Dhaka");

    const invalid = await agents.customer.patch("/api/users/me").send({
      phone: "abc",
    });
    expect(invalid.status).toBe(400);
    expect(Array.isArray(invalid.body.errors)).toBe(true);
  });

  it("blocks self-promotion to admin through profile and BetterAuth update endpoints", async () => {
    const before = (await agents.customer.get("/api/users/me")).body.data;

    const profileAttempt = await agents.customer
      .patch("/api/users/me")
      .send({ role: "admin" });
    expect(profileAttempt.status).toBe(400);

    // Email is the ownership key for services/bookings/payments, so BetterAuth
    // rejects email changes outright.
    const emailAttempt = await authRequest(
      agents.customer.post("/api/auth/update-user"),
    ).send({ email: "hacked@example.com" });
    expect(emailAttempt.status).toBe(400);
    expect(emailAttempt.body.message).toContain("Email can not be updated");

    // BetterAuth accepts the additional `role` field, but the database hook
    // strips it, so the request cannot change authorization.
    const roleAttempt = await authRequest(
      agents.customer.post("/api/auth/update-user"),
    ).send({ role: "admin" });
    expect(roleAttempt.status).toBe(400);
    expect(roleAttempt.body.message).toMatch(/Role cannot be changed/i);

    const me = await agents.customer.get("/api/users/me");
    expect(me.body.data.role).toBe("customer");
    expect(me.body.data.email).toBe(ACCOUNTS.customer.email);
    expect(me.body.data.name).toBe(before.name);
  });

  it("issues a signed JWT that authenticates API requests as Bearer token", async () => {
    const tokenRes = await authRequest(agents.customer.get("/api/auth/token"));
    expect(tokenRes.status).toBe(200);
    expect(typeof tokenRes.body.token).toBe("string");

    const me = await request(app)
      .get("/api/users/me")
      .set("Authorization", `Bearer ${tokenRes.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(ACCOUNTS.customer.email);

    const tampered = `${tokenRes.body.token.slice(0, -3)}abc`;
    const bad = await request(app)
      .get("/api/users/me")
      .set("Authorization", `Bearer ${tampered}`);
    expect(bad.status).toBe(401);

    const malformed = await request(app)
      .get("/api/users/me")
      .set("Authorization", "Bearer not-a-jwt");
    expect(malformed.status).toBe(401);
  });

  it("rejects unauthenticated, unknown and invalid user ids appropriately", async () => {
    expect((await request(app).get("/api/users")).status).toBe(401);
    expect((await agents.customer.get("/api/users")).status).toBe(403);
    expect((await agents.admin.get("/api/users/not-an-object-id")).status).toBe(400);
    expect(
      (await agents.admin.get(`/api/users/${new ObjectId().toHexString()}`)).status,
    ).toBe(404);
  });
});

describe("Services", () => {
  it("prevents customers and unauthenticated users from creating services", async () => {
    const asCustomer = await agents.customer.post("/api/services").send(validService());
    expect(asCustomer.status).toBe(403);

    const anonymous = await request(app).post("/api/services").send(validService());
    expect(anonymous.status).toBe(401);
  });

  it("rejects invalid service input", async () => {
    const res = await agents.technician.post("/api/services").send({
      ...validService(),
      image: "http://insecure.example.com/image.jpg",
      price: 0,
      unexpected: "value",
    });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it("creates services as pending and hides them from the public catalogue", async () => {
    const res = await agents.technician.post("/api/services").send(validService());
    expect(res.status).toBe(201);
    expect(res.body.data.approvalStatus).toBe("pending");
    expect(res.body.data.technicianEmail).toBe(ACCOUNTS.technician.email);
    expect(res.body.data.technicianName).toBe(ACCOUNTS.technician.name);
    state.service1Id = res.body.data._id;

    const publicList = await request(app).get("/api/services");
    expect(publicList.status).toBe(200);
    expect(publicList.body.pagination.total).toBe(0);

    const publicDetail = await request(app).get(`/api/services/${state.service1Id}`);
    expect(publicDetail.status).toBe(404);

    const mine = await agents.technician.get("/api/services/technician/my-services");
    expect(mine.status).toBe(200);
    expect(mine.body.pagination.total).toBe(1);
  });

  it("allows only admins to approve services", async () => {
    const forbidden = await agents.technician
      .patch(`/api/api-services-placeholder/${state.service1Id}/approval`)
      .send({ approvalStatus: "approved" });
    expect(forbidden.status).toBe(404); // route does not exist

    const realForbidden = await agents.customer
      .patch(`/api/services/${state.service1Id}/approval`)
      .send({ approvalStatus: "approved" });
    expect(realForbidden.status).toBe(403);

    const invalidStatus = await agents.admin
      .patch(`/api/services/${state.service1Id}/approval`)
      .send({ approvalStatus: "pending" });
    expect(invalidStatus.status).toBe(400);

    const approved = await agents.admin
      .patch(`/api/services/${state.service1Id}/approval`)
      .send({ approvalStatus: "approved" });
    expect(approved.status).toBe(200);
    expect(approved.body.data.approvalStatus).toBe("approved");
  });

  it("lists approved services with search, category filter, sorting and pagination", async () => {
    const all = await request(app).get("/api/services");
    expect(all.status).toBe(200);
    expect(all.body.pagination.total).toBe(1);
    expect(all.body.data[0]._id).toBe(state.service1Id);

    const search = await request(app).get("/api/services?search=compressor");
    expect(search.body.pagination.total).toBe(1);

    const noMatch = await request(app).get("/api/services?search=refrigerator");
    expect(noMatch.body.pagination.total).toBe(0);

    const category = await request(app).get("/api/services?category=air%20conditioner");
    expect(category.body.pagination.total).toBe(1);

    const sorted = await request(app).get("/api/services?sort=price_desc&page=1&limit=1");
    expect(sorted.body.data).toHaveLength(1);

    const badLimit = await request(app).get("/api/services?limit=500");
    expect(badLimit.status).toBe(400);

    const badId = await request(app).get("/api/services/not-an-id");
    expect(badId.status).toBe(400);
  });

  it("allows only the owning technician to update a service and resets approval", async () => {
    const forbidden = await agents.otherTechnician
      .patch(`/api/services/${state.service1Id}`)
      .send({ price: 1 });
    expect(forbidden.status).toBe(403);

    const updated = await agents.technician
      .patch(`/api/services/${state.service1Id}`)
      .send({ price: 59.5 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.price).toBe(59.5);
    expect(updated.body.data.approvalStatus).toBe("pending");

    const hidden = await request(app).get(`/api/services/${state.service1Id}`);
    expect(hidden.status).toBe(404);

    const reapproved = await agents.admin
      .patch(`/api/services/${state.service1Id}/approval`)
      .send({ approvalStatus: "approved" });
    expect(reapproved.status).toBe(200);
  });

  it("creates additional services needed for booking and ownership tests", async () => {
    const pendingService = await agents.technician
      .post("/api/services")
      .send(validService({ title: "Washing Machine Repair", category: "Washing Machine" }));
    expect(pendingService.status).toBe(201);
    state.service2Id = pendingService.body.data._id;

    const otherService = await agents.otherTechnician
      .post("/api/services")
      .send(validService({ title: "Refrigerator Repair", category: "Refrigerator" }));
    expect(otherService.status).toBe(201);
    state.otherServiceId = otherService.body.data._id;

    const forbiddenDelete = await agents.technician.delete(
      `/api/services/${state.otherServiceId}`,
    );
    expect(forbiddenDelete.status).toBe(403);

    const deleted = await agents.otherTechnician.delete(
      `/api/services/${state.otherServiceId}`,
    );
    expect(deleted.status).toBe(200);
  });

  it("rejects invalid uploads and uploads a valid image through ImgBB", async () => {
    const invalid = await agents.technician
      .post("/api/services/upload-image")
      .send({ image: "data:image/png;base64,aGVsbG8=" });
    expect(invalid.status).toBe(400);

    const missing = await agents.technician.post("/api/services/upload-image").send({});
    expect(missing.status).toBe(400);

    const customerUpload = await agents.customer
      .post("/api/services/upload-image")
      .send({ image: PNG_DATA_URI });
    expect(customerUpload.status).toBe(403);

    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            url: "https://i.ibb.co/test/uploaded.png",
            display_url: "https://ibb.co/test",
            width: 1,
            height: 1,
            size: 68,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    try {
      const ok = await agents.technician
        .post("/api/services/upload-image")
        .send({ image: PNG_DATA_URI });
      expect(ok.status).toBe(201);
      expect(ok.body.data.url).toBe("https://i.ibb.co/test/uploaded.png");
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [calledUrl, options] = fetchMock.mock.calls[0];
      expect(calledUrl).toContain("https://api.imgbb.com/1/upload?key=");
      expect(options.method).toBe("POST");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("Bookings", () => {
  it("allows only customers to create bookings", async () => {
    const res = await agents.technician
      .post("/api/bookings")
      .send(validBooking(state.service1Id));
    expect(res.status).toBe(403);
  });

  it("rejects bookings for unapproved services", async () => {
    const res = await agents.customer
      .post("/api/bookings")
      .send(validBooking(state.service2Id));
    expect(res.status).toBe(404);
  });

  it("validates booking input", async () => {
    const res = await agents.customer.post("/api/bookings").send({
      serviceId: state.service1Id,
      phone: "bad",
      address: "short",
      preferredDate: "2000-01-01",
      problemDescription: "too short",
    });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it("creates a repair request with server-owned ownership and status", async () => {
    const res = await agents.customer
      .post("/api/bookings")
      .send({
        ...validBooking(state.service1Id),
        customerEmail: "attacker@example.com",
        status: "completed",
        paymentStatus: "paid",
        finalAmount: 1,
      });
    // Unknown ownership/payment fields are rejected by the strict schema.
    expect(res.status).toBe(400);

    const ok = await agents.customer
      .post("/api/bookings")
      .send(validBooking(state.service1Id));
    expect(ok.status).toBe(201);
    expect(ok.body.data.status).toBe("requested");
    expect(ok.body.data.paymentStatus).toBe("unpaid");
    expect(ok.body.data.finalAmount).toBeNull();
    expect(ok.body.data.customerEmail).toBe(ACCOUNTS.customer.email);
    expect(ok.body.data.technicianEmail).toBe(ACCOUNTS.technician.email);
    expect(ok.body.data.serviceTitle).toBe("Split AC Repair and Gas Refill");
    state.booking1Id = ok.body.data._id;
  });

  it("prevents a customer from having two active requests for the same service", async () => {
    const res = await agents.customer
      .post("/api/bookings")
      .send(validBooking(state.service1Id));
    expect(res.status).toBe(409);
    expect(res.body.message).toContain("active request");
  });

  it("shows bookings only to their customer, assigned technician and admins", async () => {
    const techList = await agents.technician.get("/api/bookings/technician/requests");
    expect(techList.status).toBe(200);
    expect(techList.body.pagination.total).toBe(1);

    const otherTechList = await agents.otherTechnician.get(
      "/api/bookings/technician/requests",
    );
    expect(otherTechList.body.pagination.total).toBe(0);

    const customerList = await agents.customer.get("/api/bookings/my-bookings");
    expect(customerList.status).toBe(200);
    expect(customerList.body.pagination.total).toBe(1);

    const otherCustomerView = await agents.otherCustomer.get(
      `/api/bookings/${state.booking1Id}`,
    );
    expect(otherCustomerView.status).toBe(403);

    const adminView = await agents.admin.get(`/api/bookings/${state.booking1Id}`);
    expect(adminView.status).toBe(200);

    const otherTechStatus = await agents.otherTechnician
      .patch(`/api/bookings/${state.booking1Id}/status`)
      .send({ status: "accepted" });
    expect(otherTechStatus.status).toBe(403);
  });

  it("enforces the allowed status transition graph", async () => {
    const invalidJump = await agents.technician
      .patch(`/api/bookings/${state.booking1Id}/status`)
      .send({ status: "completed", finalAmount: 50 });
    expect(invalidJump.status).toBe(409);

    const accepted = await agents.technician
      .patch(`/api/bookings/${state.booking1Id}/status`)
      .send({ status: "accepted" });
    expect(accepted.status).toBe(200);
    expect(accepted.body.data.status).toBe("accepted");

    const cancelAfterAccept = await agents.customer.patch(
      `/api/bookings/${state.booking1Id}/cancel`,
    );
    expect(cancelAfterAccept.status).toBe(409);

    const inProgress = await agents.technician
      .patch(`/api/bookings/${state.booking1Id}/status`)
      .send({ status: "in-progress" });
    expect(inProgress.status).toBe(200);

    const missingAmount = await agents.technician
      .patch(`/api/bookings/${state.booking1Id}/status`)
      .send({ status: "completed" });
    expect(missingAmount.status).toBe(400);

    const prematureAmount = await agents.technician
      .patch(`/api/bookings/${state.booking1Id}/status`)
      .send({ status: "completed", finalAmount: 0 });
    expect(prematureAmount.status).toBe(400);

    const completed = await agents.technician
      .patch(`/api/bookings/${state.booking1Id}/status`)
      .send({ status: "completed", finalAmount: 45.5 });
    expect(completed.status).toBe(200);
    expect(completed.body.data.status).toBe("completed");
    expect(completed.body.data.finalAmount).toBe(45.5);
    expect(completed.body.data.paymentStatus).toBe("unpaid");

    const afterComplete = await agents.technician
      .patch(`/api/bookings/${state.booking1Id}/status`)
      .send({ status: "in-progress" });
    expect(afterComplete.status).toBe(409);
  });

  it("allows cancellation only while status is requested and only by its customer", async () => {
    const created = await agents.customer
      .post("/api/bookings")
      .send(validBooking(state.service1Id));
    expect(created.status).toBe(201);
    state.booking2Id = created.body.data._id;

    const otherCustomerCancel = await agents.otherCustomer.patch(
      `/api/bookings/${state.booking2Id}/cancel`,
    );
    expect(otherCustomerCancel.status).toBe(403);

    const cancelled = await agents.customer.patch(`/api/bookings/${state.booking2Id}/cancel`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe("cancelled");

    const again = await agents.customer.patch(`/api/bookings/${state.booking2Id}/cancel`);
    expect(again.status).toBe(409);

    // A cancelled request no longer blocks a new active request for the same service.
    const rebooked = await agents.customer
      .post("/api/bookings")
      .send(validBooking(state.service1Id));
    expect(rebooked.status).toBe(201);
    state.booking3Id = rebooked.body.data._id;
  });

  it("creates a second completed booking used for payment mismatch checks", async () => {
    const approve = await agents.admin
      .patch(`/api/services/${state.service2Id}/approval`)
      .send({ approvalStatus: "approved" });
    expect(approve.status).toBe(200);

    const created = await agents.customer
      .post("/api/bookings")
      .send(validBooking(state.service2Id));
    expect(created.status).toBe(201);
    state.booking4Id = created.body.data._id;

    for (const [status, finalAmount] of [
      ["accepted", undefined],
      ["in-progress", undefined],
      ["completed", 20],
    ]) {
      const res = await agents.technician
        .patch(`/api/bookings/${state.booking4Id}/status`)
        .send(finalAmount === undefined ? { status } : { status, finalAmount });
      expect(res.status).toBe(200);
    }
  });

  it("prevents deleting a service that has active bookings", async () => {
    const res = await agents.technician.delete(`/api/services/${state.service1Id}`);
    expect(res.status).toBe(409);
  });
});

describe("Payments", () => {
  it("rejects checkout for bookings that are not completed, not owned, or already paid", async () => {
    const notCompleted = await agents.customer
      .post("/api/payments/create-checkout-session")
      .send({ bookingId: state.booking3Id });
    expect(notCompleted.status).toBe(409);

    const wrongCustomer = await agents.otherCustomer
      .post("/api/payments/create-checkout-session")
      .send({ bookingId: state.booking1Id });
    expect(wrongCustomer.status).toBe(403);

    const wrongRole = await agents.technician
      .post("/api/payments/create-checkout-session")
      .send({ bookingId: state.booking1Id });
    expect(wrongRole.status).toBe(403);

    const tamperedAmount = await agents.customer
      .post("/api/payments/create-checkout-session")
      .send({ bookingId: state.booking1Id, amount: 1 });
    expect(tamperedAmount.status).toBe(400);
  });

  it("creates a checkout session using the server-stored finalAmount", async () => {
    stripeMocks.createCheckoutSessionForBooking.mockClear();
    const res = await agents.customer
      .post("/api/payments/create-checkout-session")
      .send({ bookingId: state.booking1Id });
    expect(res.status).toBe(201);
    expect(res.body.data.url).toContain("checkout.stripe.com");
    expect(stripeMocks.createCheckoutSessionForBooking).toHaveBeenCalledTimes(1);

    const bookingPassedToStripe = stripeMocks.createCheckoutSessionForBooking.mock.calls[0][0];
    expect(bookingPassedToStripe._id.toString()).toBe(state.booking1Id);
    expect(bookingPassedToStripe.finalAmount).toBe(45.5);
  });

  it("rejects webhooks with missing or invalid Stripe signatures", async () => {
    const event = checkoutEvent({
      eventId: "evt_invalid_sig",
      bookingId: state.booking1Id,
      amountTotal: 4550,
      paymentIntent: "pi_invalid",
    });
    const payload = JSON.stringify(event);

    const missing = await request(app)
      .post("/api/payments/webhook")
      .set("Content-Type", "application/json")
      .send(payload);
    expect(missing.status).toBe(400);

    const invalid = await request(app)
      .post("/api/payments/webhook")
      .set("Content-Type", "application/json")
      .set("stripe-signature", "t=1,v1=deadbeef")
      .send(payload);
    expect(invalid.status).toBe(400);

    expect(await db.collection("payments").countDocuments({})).toBe(0);
    const booking = await db
      .collection("bookings")
      .findOne({ _id: new ObjectId(state.booking1Id) });
    expect(booking.paymentStatus).toBe("unpaid");
  });

  it("records a verified payment once and marks the booking paid", async () => {
    const event = checkoutEvent({
      eventId: "evt_paid_1",
      bookingId: state.booking1Id,
      amountTotal: 4550,
      paymentIntent: "pi_test_1",
      sessionId: "cs_test_1",
    });
    const res = await signedWebhook(event);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: true, duplicate: false });

    const payments = await db.collection("payments").find({}).toArray();
    expect(payments).toHaveLength(1);
    expect(payments[0]).toMatchObject({
      bookingId: new ObjectId(state.booking1Id),
      customerEmail: ACCOUNTS.customer.email,
      technicianEmail: ACCOUNTS.technician.email,
      transactionId: "pi_test_1",
      amount: 45.5,
      currency: "usd",
      status: "succeeded",
      paymentMethod: "card",
      stripeEventId: "evt_paid_1",
    });

    const booking = await db
      .collection("bookings")
      .findOne({ _id: new ObjectId(state.booking1Id) });
    expect(booking.paymentStatus).toBe("paid");

    state.paymentId = payments[0]._id.toString();
  });

  it("handles webhook retries and duplicate deliveries idempotently", async () => {
    const replay = await signedWebhook(
      checkoutEvent({
        eventId: "evt_paid_1",
        bookingId: state.booking1Id,
        amountTotal: 4550,
        paymentIntent: "pi_test_1",
        sessionId: "cs_test_1",
      }),
    );
    expect(replay.status).toBe(200);
    expect(replay.body.duplicate).toBe(true);

    const differentEventSameIntent = await signedWebhook(
      checkoutEvent({
        eventId: "evt_paid_1_retry_event",
        bookingId: state.booking1Id,
        amountTotal: 4550,
        paymentIntent: "pi_test_1",
        sessionId: "cs_test_1",
      }),
    );
    expect(differentEventSameIntent.status).toBe(200);
    expect(differentEventSameIntent.body.duplicate).toBe(true);

    const secondSessionSameBooking = await signedWebhook(
      checkoutEvent({
        eventId: "evt_paid_2_second_session",
        bookingId: state.booking1Id,
        amountTotal: 4550,
        paymentIntent: "pi_test_2",
        sessionId: "cs_test_2",
      }),
    );
    expect(secondSessionSameBooking.status).toBe(200);
    expect(secondSessionSameBooking.body.duplicate).toBe(true);

    expect(
      await db.collection("payments").countDocuments({
        bookingId: new ObjectId(state.booking1Id),
      }),
    ).toBe(1);
  });

  it("ignores unrelated events and unpaid completed sessions", async () => {
    const ignored = await signedWebhook({
      id: "evt_other_type",
      object: "event",
      type: "customer.created",
      data: { object: { id: "cus_test" } },
    });
    expect(ignored.status).toBe(200);
    expect(ignored.body.ignored).toBe(true);

    const pending = await signedWebhook(
      checkoutEvent({
        eventId: "evt_unpaid_session",
        bookingId: state.booking4Id,
        amountTotal: 2000,
        paymentIntent: "pi_unpaid",
        paymentStatus: "unpaid",
      }),
    );
    expect(pending.status).toBe(200);
    expect(pending.body.pending).toBe(true);

    expect(await db.collection("payments").countDocuments({})).toBe(1);
  });

  it("rejects a signed webhook whose amount does not match the booking", async () => {
    const mismatch = await signedWebhook(
      checkoutEvent({
        eventId: "evt_mismatch_amount",
        bookingId: state.booking4Id,
        amountTotal: 1000,
        paymentIntent: "pi_mismatch",
      }),
    );
    expect(mismatch.status).toBe(400);

    const booking4 = await db
      .collection("bookings")
      .findOne({ _id: new ObjectId(state.booking4Id) });
    expect(booking4.paymentStatus).toBe("unpaid");
    expect(await db.collection("payments").countDocuments({})).toBe(1);
  });

  it("blocks a new checkout once the booking is paid", async () => {
    const res = await agents.customer
      .post("/api/payments/create-checkout-session")
      .send({ bookingId: state.booking1Id });
    expect(res.status).toBe(409);
  });

  it("shows payment history only to the relevant customer and technician", async () => {
    const customerPayments = await agents.customer.get("/api/payments/my-payments");
    expect(customerPayments.status).toBe(200);
    expect(customerPayments.body.pagination.total).toBe(1);
    expect(customerPayments.body.data[0]._id).toBe(state.paymentId);
    expect(customerPayments.body.data[0].amount).toBe(45.5);

    const techPayments = await agents.technician.get("/api/payments/my-payments");
    expect(techPayments.body.pagination.total).toBe(1);

    const otherPayments = await agents.otherCustomer.get("/api/payments/my-payments");
    expect(otherPayments.body.pagination.total).toBe(0);

    const unauth = await request(app).get("/api/payments/my-payments");
    expect(unauth.status).toBe(401);
  });
});

describe("Admin APIs and dashboard", () => {
  it("restricts admin endpoints to admins", async () => {
    expect((await request(app).get("/api/admin/stats")).status).toBe(401);
    expect((await agents.customer.get("/api/admin/stats")).status).toBe(403);
    expect((await agents.technician.get("/api/admin/users")).status).toBe(403);
    expect((await agents.customer.get("/api/admin/payments")).status).toBe(403);
  });

  it("returns accurate dashboard statistics and paid revenue", async () => {
    const res = await agents.admin.get("/api/admin/stats");
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      totalUsers: 5,
      totalTechnicians: 2,
      totalCustomers: 2,
      totalAdmins: 1,
      totalServices: 2,
      pendingServices: 0,
      totalBookings: 4,
      completedBookings: 2,
      totalPaidRevenue: 45.5,
      currency: "usd",
    });
  });

  it("lets admins list and search users", async () => {
    const all = await agents.admin.get("/api/admin/users?limit=50");
    expect(all.status).toBe(200);
    expect(all.body.pagination.total).toBe(5);
    expect(all.body.data.every((u) => u.password === undefined)).toBe(true);

    const techs = await agents.admin.get("/api/users?role=technician");
    expect(techs.status).toBe(200);
    expect(techs.body.pagination.total).toBe(2);

    const search = await agents.admin.get("/api/admin/users?search=Customer%20Two");
    expect(search.body.pagination.total).toBe(1);

    const single = await agents.admin.get(`/api/users/${users.customer.id}`);
    expect(single.status).toBe(200);
    expect(single.body.data.email).toBe(ACCOUNTS.customer.email);
  });

  it("lets admins change roles but blocks self-changes, invalid roles and non-admin attempts", async () => {
    const targetId = users.otherCustomer.id;

    const nonAdmin = await agents.customer
      .patch(`/api/users/${targetId}/role`)
      .send({ role: "admin" });
    expect(nonAdmin.status).toBe(403);

    const selfChange = await agents.admin
      .patch(`/api/users/${users.admin.id}/role`)
      .send({ role: "customer" });
    expect(selfChange.status).toBe(400);

    const invalidRole = await agents.admin
      .patch(`/api/admin/users/${targetId}/role`)
      .send({ role: "superadmin" });
    expect(invalidRole.status).toBe(400);

    const promoted = await agents.admin
      .patch(`/api/users/${targetId}/role`)
      .send({ role: "technician" });
    expect(promoted.status).toBe(200);
    expect(promoted.body.data.role).toBe("technician");

    const technicianNow = await agents.admin.get(`/api/admin/users?role=technician`);
    expect(technicianNow.body.pagination.total).toBe(3);

    const demoted = await agents.admin
      .patch(`/api/admin/users/${targetId}/role`)
      .send({ role: "customer" });
    expect(demoted.status).toBe(200);
    expect(demoted.body.data.role).toBe("customer");
  });

  it("lets admins filter all services, bookings and payments", async () => {
    const services = await agents.admin.get("/api/admin/services?limit=50");
    expect(services.status).toBe(200);
    expect(services.body.pagination.total).toBe(2);

    const approvedServices = await agents.admin.get(
      "/api/admin/services?approvalStatus=approved",
    );
    expect(approvedServices.body.pagination.total).toBe(2);

    const completedBookings = await agents.admin.get(
      "/api/admin/bookings?status=completed",
    );
    expect(completedBookings.body.pagination.total).toBe(2);

    const paidBookings = await agents.admin.get("/api/admin/bookings?paymentStatus=paid");
    expect(paidBookings.body.pagination.total).toBe(1);

    const payments = await agents.admin.get("/api/admin/payments");
    expect(payments.status).toBe(200);
    expect(payments.body.pagination.total).toBe(1);
    expect(payments.body.data[0].transactionId).toBe("pi_test_1");

    const filteredPayments = await agents.admin.get(
      "/api/admin/payments?customerEmail=customer@example.com",
    );
    expect(filteredPayments.body.pagination.total).toBe(1);

    const otherCustomerPayments = await agents.admin.get(
      "/api/admin/payments?customerEmail=customer2@example.com",
    );
    expect(otherCustomerPayments.body.pagination.total).toBe(0);
  });
});

describe("Server lifecycle", () => {
  it("starts a real HTTP server on an ephemeral port and answers requests", async () => {
    const started = await serverModule.startServer({ port: 0 });
    try {
      const res = await fetch(`http://127.0.0.1:${started.port}/`);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        success: true,
        message: "Welcome to FixMate API!",
      });
    } finally {
      await new Promise((resolve) => started.server.close(resolve));
    }
  });

  it("reports the database as disconnected after shutdown closes MongoDB", async () => {
    await serverModule.shutdown(null, "TEST_SHUTDOWN", { exit: false });
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(503);
    expect(res.body.database).toBe("disconnected");
  });
});
