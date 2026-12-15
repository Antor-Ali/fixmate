# FixMate API Server

Production-ready backend for **FixMate**, a smart device & home appliance repair platform where:

- **Customers** browse approved services, book repairs, track status and pay online.
- **Technicians** publish services (after admin approval), accept/manage repair requests and set the final bill.
- **Admins** approve services, manage user roles and monitor users, bookings, services and revenue.

Built with **Node.js + Express 5 + MongoDB (native driver) + BetterAuth + Stripe + ImgBB**, written in JavaScript ES Modules.

---

## Table of Contents

1. [Highlights](#highlights)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Quick Start](#quick-start)
5. [Environment Variables](#environment-variables)
6. [Authentication & Authorization](#authentication--authorization)
7. [API Reference](#api-reference)
8. [Data Model](#data-model)
9. [Business Rules](#business-rules)
10. [Payments (Stripe)](#payments-stripe)
11. [Image Uploads (ImgBB)](#image-uploads-imgbb)
12. [Security](#security)
13. [Testing](#testing)
14. [Deployment Notes](#deployment-notes)
15. [Troubleshooting](#troubleshooting)
16. [Credentials You Must Provide](#credentials-you-must-provide)
17. [Known Limitations / Next Steps](#known-limitations--next-steps)

---

## Highlights

- **BetterAuth 1.7** handles passwords, sessions, email/password sign-up & sign-in, and JWKS-signed JWTs.
  - Session cookies **and** `Authorization: Bearer <token>` are accepted.
  - The application `users` collection is shared with BetterAuth (`usePlural: true`).
- **Role-based access control** for `customer`, `technician` and `admin`.
  - Role is server-owned. Public sign-up can only choose `customer` or `technician`.
  - Role changes are admin-only via dedicated endpoints, read fresh from MongoDB on every request.
- **Service approval workflow**: new/edited services are always `pending` until an admin approves them.
- **Booking state machine** with ownership checks and a database-level unique partial index preventing duplicate active requests.
- **Stripe Checkout** payments with server-derived amounts, raw-body webhook signature verification and idempotent payment recording.
- **ImgBB** image uploads (multipart or base64 data URL) with magic-byte file type detection and size limits. Nothing is stored on local disk.
- **Input validation** with Zod 4 (`strict` schemas reject mass-assignment fields), NoSQL-injection/prototype-pollution guards and centralized error handling.
- **Tests**: 50 Vitest + Supertest tests running against a real in-memory MongoDB instance.

---

## Tech Stack

| Area | Technology |
| --- | --- |
| Runtime | Node.js 20+ (tested on Node 26.13.0) |
| Web framework | Express 5.3 |
| Database | MongoDB native driver 7.x (no Mongoose) |
| Auth | BetterAuth 1.7.30 + `@better-auth/mongo-adapter` + JWT plugin (JWKS) |
| Validation | Zod 4 |
| Payments | Stripe Node SDK 23.x (Checkout Sessions + signed webhooks) |
| Image hosting | ImgBB REST API (via built-in `fetch`/`FormData`) |
| File upload parsing | Multer (memory storage) |
| Security | Helmet, CORS allow-list, BetterAuth rate limiter (non-test) |
| Tests | Vitest 5, Supertest, `mongodb-memory-server` |
| Dev tooling | Nodemon, dotenv |

---

## Project Structure

```text
fixmate-server/
├── app.js                     # Express app: middleware, BetterAuth, routes, 404, error handler
├── server.js                  # Startup (DB → indexes → transaction probe → auth → listen) + graceful shutdown
├── config/
│   ├── env.js                 # Zod-validated environment configuration
│   ├── db.js                  # Shared MongoClient, index setup, transaction detection/helper
│   ├── auth.js                # BetterAuth instance, JWT plugin, database hooks
│   └── stripe.js              # Lazy Stripe client
├── middleware/
│   ├── authenticate.js        # Bearer JWT or BetterAuth cookie session → fresh user from DB
│   ├── authorize.js           # Role guard
│   ├── validate.js            # Body/query/params validation
│   ├── sanitize.js            # Rejects `$`/dot/prototype-pollution keys in JSON bodies
│   ├── upload.js              # Multer memory upload (field name `image`)
│   ├── notFound.js            # JSON 404
│   └── errorHandler.js        # Centralized error responses
├── controllers/
│   ├── user.controller.js     # Profile, admin user list, role updates
│   ├── service.controller.js  # Service CRUD, approval, my-services, image upload
│   ├── booking.controller.js  # Booking creation, lists, status transitions, cancellation
│   ├── payment.controller.js  # Checkout session, webhook, payment history
│   └── admin.controller.js    # Dashboard stats, admin lists
├── routes/
│   ├── user.routes.js         # /api/users
│   ├── service.routes.js      # /api/services
│   ├── booking.routes.js      # /api/bookings
│   ├── payment.routes.js      # /api/payments
│   └── admin.routes.js        # /api/admin
├── services/
│   ├── auth.service.js        # Resolve session/JWT to user document
│   ├── stripe.service.js      # Checkout session creation, webhook event construction
│   └── imgbb.service.js       # Image validation + ImgBB upload
├── validators/                # Zod schemas (common, user, service, booking, payment, admin)
├── utils/                     # ApiError, asyncHandler, response helpers, domain helpers
├── tests/
│   └── api.test.js            # End-to-end API tests (50 tests)
├── .env.example               # Documented environment template
└── README.md
```

---

## Quick Start

### 1. Prerequisites

- Node.js **20 or newer** (needed for built-in `fetch`, `FormData`, `Blob`, `AbortSignal.timeout`)
- A MongoDB database:
  - **MongoDB Atlas** (recommended; it is a replica set, so transactions work), or
  - a **local MongoDB** (standalone is supported via an automatic non-transactional fallback).
- Optional for live features:
  - Stripe account (test mode keys)
  - ImgBB API key
  - Stripe CLI (for local webhook forwarding)

### 2. Install dependencies

```bash
cd fixmate-server
npm install
```

### 3. Configure environment

```bash
# Windows PowerShell
Copy-Item .env.example .env
# macOS / Linux
cp .env.example .env
```

Edit `.env` and fill in the values described in [Environment Variables](#environment-variables). At minimum you need:

- `DATABASE_URL` (or `MONGODB_URI`)
- `BETTER_AUTH_SECRET` (32+ random characters)
- `BETTER_AUTH_URL` (this backend, e.g. `http://localhost:5000`)
- `CLIENT_URL` (your frontend origin, e.g. `http://localhost:3000`)

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Run the server

```bash
npm run dev     # nodemon, restarts on file changes
# or
npm start       # plain Node
```

On startup the server:

1. Validates environment variables.
2. Connects to MongoDB.
3. Creates application indexes.
4. Probes transaction support (replica set vs standalone).
5. Initializes BetterAuth.
6. Listens on `PORT` (default `5000`).

Check it:

```bash
curl http://localhost:5000/
# {"success":true,"message":"Welcome to FixMate API!"}

curl http://localhost:5000/api/health
# {"success":true,"message":"FixMate server is healthy","database":"connected",...}
```

### 5. Run tests

```bash
npm test
```

The first test run downloads a MongoDB 4.4.29 binary for `mongodb-memory-server` (~278 MB, cached under `~/.cache/mongodb-binaries` on Windows). No external database or API keys are needed to run the tests.

---

## Environment Variables

All variables are validated at startup by `config/env.js`. Invalid values stop the server with an error naming the variable (never printing secret values). In `NODE_ENV=production`, Stripe and ImgBB keys are **mandatory**.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `test` or `production`. |
| `PORT` | No | `5000` | HTTP port (1–65535). |
| `TRUST_PROXY` | No | `false` | Set `true` when behind a trusted reverse proxy so client IPs are correct. |
| `DATABASE_URL` | Yes* | – | MongoDB connection string. *Or use the alias `MONGODB_URI`. If both are set, `DATABASE_URL` wins. |
| `MONGODB_URI` | Yes* | – | Backward-compatible alias for `DATABASE_URL`. |
| `DB_NAME` | No | `fixmate` | Database name selected on the MongoDB client. |
| `CLIENT_URL` | No | `http://localhost:3000` | Frontend base URL. Used for CORS, BetterAuth trusted origins and Stripe success/cancel redirects. Trailing slashes are stripped. |
| `ALLOWED_ORIGINS` | No | empty | Comma-separated extra browser origins allowed by CORS (in addition to `CLIENT_URL`'s origin). |
| `BETTER_AUTH_URL` | **Yes** | – | Public URL of **this backend** (e.g. `http://localhost:5000` or `https://api.example.com`). BetterAuth is mounted at `/api/auth`. |
| `BETTER_AUTH_SECRET` | **Yes** | – | At least 32 characters. Signs/encrypts auth data. Use a different value per environment. |
| `STRIPE_SECRET_KEY` | Prod: Yes | empty | `sk_test_...` or `sk_live_...`. If empty, checkout returns `503`. |
| `STRIPE_WEBHOOK_SECRET` | Prod: Yes | empty | `whsec_...` from the Stripe webhook endpoint / Stripe CLI. If empty, webhook returns `503`. |
| `STRIPE_CURRENCY` | No | `usd` | 3-letter lowercase ISO currency used for Checkout and webhook verification. |
| `IMGBB_API_KEY` | Prod: Yes | empty | ImgBB API key. If empty, uploads return `503`. |
| `MAX_IMAGE_SIZE_MB` | No | `5` | 1–10. Maximum accepted image size for uploads (multipart and base64 JSON). Also sizes the JSON body limit. |

> **Why there is no `JWT_SECRET`:** the JWT plugin in BetterAuth signs tokens with a JWKS key pair managed by BetterAuth and verified in-process with `auth.api.verifyJWT`. Adding a separate static JWT secret would create a second, unused signing mechanism.

> **Why `BETTER_AUTH_URL` is the backend URL:** BetterAuth is an Express handler mounted at `/api/auth/*` on this server, so its base URL must be this API's URL, not the Next.js frontend URL.

---

## Authentication & Authorization

### How it works

BetterAuth is mounted at `/api/auth/*` before `express.json()` (it reads the request stream itself). It uses the same MongoDB database and the same `users` collection as the rest of the app (`usePlural: true`), so there is one user identity for auth and business data.

Passwords are hashed and stored by BetterAuth in its infrastructure `accounts` collection — never in `users`.

The app accepts two authentication methods on API routes:

1. **Session cookie** (browser same-site clients). BetterAuth sets an HTTP-only cookie after sign-up/sign-in.
2. **Bearer JWT** (cross-origin or mobile clients): send `Authorization: Bearer <token>`.

Both resolve to a **fresh user document loaded from MongoDB on every request**, so an admin role change or demotion takes effect immediately even if a JWT still carries an old role claim.

> If an `Authorization` header is present, it is always used. An invalid/expired Bearer token returns `401` even if a valid cookie is also attached.

### BetterAuth endpoints

All standard BetterAuth email/password endpoints are available under `/api/auth`:

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/sign-up/email` | Register a user. Body: `{ name, email, password, role?, phone?, area?, bio? }`. `role` may only be `customer` (default) or `technician`. `admin` is rejected with `400`. |
| `POST` | `/api/auth/sign-in/email` | Sign in. Body: `{ email, password }`. Sets the session cookie. |
| `POST` | `/api/auth/sign-out` | Sign out and clear the session. |
| `GET` | `/api/auth/get-session` | Return the current cookie session. |
| `GET` | `/api/auth/token` | With a valid session cookie, returns `{ "token": "<JWT>" }` (15 minute expiry). |
| `GET` | `/api/auth/jwks` | Public JWKS used to verify JWTs. |
| `POST` | `/api/auth/update-user` | BetterAuth profile update. `role`, `email` and `emailVerified` are blocked by database hooks; use `PATCH /api/users/me` for profile edits. |

**Sign-up examples**

```bash
# Customer (default role)
curl -i -X POST http://localhost:5000/api/auth/sign-up/email \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"name":"Alice Customer","email":"alice@example.com","password":"Password123!"}'

# Technician
curl -i -X POST http://localhost:5000/api/auth/sign-up/email \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"name":"Bob Technician","email":"bob@example.com","password":"Password123!","role":"technician"}'
```

**Getting a JWT for Bearer auth**

```bash
# 1. Sign in and save cookies
curl -c cookies.txt -X POST http://localhost:5000/api/auth/sign-in/email \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"email":"alice@example.com","password":"Password123!"}'

# 2. Exchange the session cookie for a JWT
curl -b cookies.txt http://localhost:5000/api/auth/token
# => {"token":"eyJ..."}

# 3. Call the API with the token
curl http://localhost:5000/api/users/me -H "Authorization: Bearer eyJ..."
```

### Creating the first admin

Public registration can never create an admin. After registering a normal account, promote it directly in MongoDB (this is a trusted operator action):

```bash
mongosh "YOUR_DATABASE_URL" --eval 'db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin", updatedAt: new Date() } })'
```

After that, the admin can promote/demote other users with `PATCH /api/users/:id/role`. Self-role changes are blocked, and the last remaining admin cannot be demoted.

### Roles

| Role | Capabilities |
| --- | --- |
| `customer` | Browse services, create/list/cancel own bookings, view own bookings, pay for completed bookings, view own payment history, edit own profile. |
| `technician` | Create/update/delete own services (each edit re-enters approval), upload service images, view/manage requests assigned to them, view payment history for their jobs, edit own profile. |
| `admin` | All admin endpoints: stats, users & roles, all services + approval, all bookings, all payments, and access to any booking by id. |

---

## API Reference

### Conventions

- Base URL (local): `http://localhost:5000`
- JSON request/response bodies unless noted.
- Protected routes accept either the BetterAuth session cookie or `Authorization: Bearer <JWT>`.
- **Success (single resource):**

  ```json
  { "success": true, "message": "Optional message", "data": { } }
  ```

- **Success (list):**

  ```json
  {
    "success": true,
    "data": [],
    "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
  }
  ```

- **Error:**

  ```json
  { "success": false, "message": "Human readable message", "errors": [{ "field": "price", "message": "..." }] }
  ```

  `errors` is present for validation failures (HTTP 400).

- **Pagination query parameters** (where supported): `page` (integer ≥ 1, default `1`), `limit` (integer 1–50, default `10`).
- **HTTP status codes used:** `200` OK, `201` Created, `400` Bad Request, `401` Unauthorized, `403` Forbidden, `404` Not Found, `409` Conflict, `413` Payload Too Large, `500` Internal Server Error, `502` Bad Gateway (upstream failure), `503` Service Unavailable (integration not configured), `504` Gateway Timeout.

---

### System

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Returns `{ "success": true, "message": "Welcome to FixMate API!" }`. |
| `GET` | `/api/health` | Public | Pings MongoDB. `200` with `database: "connected"` and `databasePingMs`, or `503` with `database: "disconnected"`. Never exposes connection strings. |

---

### Users — `/api/users`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users/me` | Any authenticated | Current user profile. |
| `PATCH` | `/api/users/me` | Any authenticated | Update own profile. |
| `GET` | `/api/users` | Admin | List/search users. |
| `GET` | `/api/users/:id` | Admin | Get one user. |
| `PATCH` | `/api/users/:id/role` | Admin | Change a user's role. |

**`PATCH /api/users/me`**

Body (strict — only these keys; at least one required):

| Field | Rules |
| --- | --- |
| `name` | 2–80 characters after trimming/whitespace cleanup |
| `image` | HTTPS URL (max 500 chars), `""` or `null` |
| `phone` | 7–20 digits, optional leading `+`, spaces or hyphens; or `""` |
| `area` | 2–100 characters; or `""` |
| `bio` | 0–500 characters (line breaks allowed); or `""` |

Sending `role`, `email` or any other field returns `400`.

```bash
curl -X PATCH http://localhost:5000/api/users/me \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Alice Updated","phone":"+8801712345678","area":"Dhanmondi, Dhaka"}'
```

**`GET /api/users`** query: `page`, `limit`, `role` (`customer|technician|admin`), `search` (name, email, phone or area; case-insensitive, max 100 chars).

**`PATCH /api/users/:id/role`** body: `{ "role": "customer" | "technician" | "admin" }`.

- `400` for invalid role or attempting to change your own role.
- `409` when demoting the last admin.
- `404` when the user does not exist.
- `400` for an invalid ObjectId.

The same operations are also available at `GET /api/admin/users` and `PATCH /api/admin/users/:id/role`.

---

### Services — `/api/services`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/services` | Public | List **approved** services. |
| `GET` | `/api/services/:id` | Public | Get an **approved** service. |
| `POST` | `/api/services` | Technician | Create a service (always starts `pending`). |
| `GET` | `/api/services/technician/my-services` | Technician | List own services in any approval state. |
| `PATCH` | `/api/services/:id` | Technician (owner) | Edit own service; resets approval to `pending`. |
| `DELETE` | `/api/services/:id` | Technician (owner) | Delete own service; blocked if active bookings exist. |
| `POST` | `/api/services/upload-image` | Technician | Upload an image to ImgBB. |
| `PATCH` | `/api/services/:id/approval` | Admin | Approve or reject a service. |

**`GET /api/services`** query:

| Parameter | Values / Rules |
| --- | --- |
| `page`, `limit` | Pagination |
| `search` | Matches title, description, category or technician name |
| `category` | Case-insensitive exact match |
| `sort` | `newest` (default), `oldest`, `price_asc`, `price_desc`, `title_asc` |

**`POST /api/services`** body (strict):

| Field | Rules |
| --- | --- |
| `title` | 5–120 chars |
| `description` | 20–2000 chars |
| `category` | 2–50 chars |
| `image` | Valid HTTPS URL (max 500 chars), typically returned by the upload endpoint |
| `price` | Number > 0 and ≤ 100000, at most 2 decimal places |

Server-owned fields (`technicianEmail`, `technicianName`, `technicianImage`, `approvalStatus`) are ignored/rejected if supplied. New services are always `approvalStatus: "pending"`.

```bash
curl -X POST http://localhost:5000/api/services \
  -H "Authorization: Bearer $TECH_TOKEN" -H "Content-Type: application/json" \
  -d '{
    "title": "Split AC Repair and Gas Refill",
    "description": "Complete diagnosis, compressor check, coil cleaning and refrigerant refill for split air conditioners.",
    "category": "Air Conditioner",
    "image": "https://i.ibb.co/example/ac-repair.jpg",
    "price": 49.99
  }'
```

**`GET /api/services/technician/my-services`** query: `page`, `limit`, `search`, `category`, `sort`, `approvalStatus` (`pending|approved|rejected`).

**`PATCH /api/services/:id`** body: any subset of `title`, `description`, `category`, `image`, `price` (at least one). Only the owning technician (`technicianEmail` match) may edit. Approval always resets to `pending`, so an approved listing must be re-reviewed after changes. Non-owners receive `403`.

**`DELETE /api/services/:id`** — only the owning technician. Returns `409` if the service has bookings in `requested`, `accepted` or `in-progress` status.

**`PATCH /api/services/:id/approval`** body: `{ "approvalStatus": "approved" | "rejected" }`. Admin only. (Also available at `PATCH /api/admin/services/:id/approval`.)

**`POST /api/services/upload-image`** — see [Image Uploads (ImgBB)](#image-uploads-imgbb).

---

### Bookings — `/api/bookings`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/bookings` | Customer | Create a repair request for an approved service. |
| `GET` | `/api/bookings/my-bookings` | Customer | List own bookings. |
| `GET` | `/api/bookings/technician/requests` | Technician | List bookings assigned to this technician. |
| `GET` | `/api/bookings/:id` | Owner customer, assigned technician, or admin | Get one booking. |
| `PATCH` | `/api/bookings/:id/status` | Assigned technician | Apply a status transition (optionally set `finalAmount` on completion). |
| `PATCH` | `/api/bookings/:id/cancel` | Owning customer | Cancel while status is `requested`. |

**`POST /api/bookings`** body (strict):

| Field | Rules |
| --- | --- |
| `serviceId` | 24-char hex ObjectId of an **approved** service |
| `phone` | 7–20 digits; may include leading `+`, spaces, hyphens |
| `address` | 10–500 chars |
| `preferredDate` | ISO date/datetime; not in the past (UTC day granularity) and within one year; stored as a Date |
| `problemDescription` | 10–1000 chars |

Server sets: `status: "requested"`, `paymentStatus: "unpaid"`, `finalAmount: null`, customer identity from the authenticated user, technician identity and service snapshot from the service document.

Errors: `404` if the service is missing or not approved; `400` if a technician tries to book their own service; `409` if the customer already has an active (`requested`, `accepted`, `in-progress`) booking for the same service (enforced by both a friendly pre-check and a unique partial index).

**Lists** query: `page`, `limit`, optional `status` (`requested|accepted|in-progress|completed|rejected|cancelled`).

**`PATCH /api/bookings/:id/status`** body (strict):

```json
{ "status": "accepted" }
{ "status": "rejected" }
{ "status": "in-progress" }
{ "status": "completed", "finalAmount": 45.5 }
```

- `finalAmount` is **required** for `completed` (> 0, ≤ 100000, max 2 decimals) and **forbidden** for any other status.
- Only the assigned technician may update status.
- Invalid transitions return `409`; the update is conditional on the current status to prevent conflicting concurrent updates.

**`PATCH /api/bookings/:id/cancel`** — only while status is `requested`; returns `409` otherwise. Only the booking's customer may cancel.

---

### Payments — `/api/payments`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/payments/create-checkout-session` | Customer | Create a Stripe Checkout Session for a completed, unpaid booking. |
| `POST` | `/api/payments/webhook` | Stripe signature | Receive and verify Stripe webhook events (raw body). |
| `GET` | `/api/payments/my-payments` | Customer / Technician / Admin | Payment history scoped by role. |

**`POST /api/payments/create-checkout-session`**

Body (strict): `{ "bookingId": "<24-char ObjectId>" }` only. Sending `amount`, `currency`, etc. returns `400`.

Checks performed:

1. Booking exists (`404`).
2. Booking belongs to the caller (`403`).
3. Booking status is `completed` (`409`).
4. Booking is not already paid (`409`).
5. `finalAmount` is a positive number (`409`).
6. No payment record already exists for the booking (`409`).

The Checkout line item uses `booking.finalAmount` stored on the server, in `STRIPE_CURRENCY`. Returns `201`:

```json
{
  "success": true,
  "message": "Checkout session created",
  "data": { "sessionId": "cs_test_...", "url": "https://checkout.stripe.com/c/pay/..." }
}
```

Returns `503` if `STRIPE_SECRET_KEY` is not configured.

Redirect URLs sent to Stripe:

- Success: `${CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`
- Cancel: `${CLIENT_URL}/payment/cancel?booking_id=<bookingId>`

**`POST /api/payments/webhook`**

- Requires the exact raw body and a valid `Stripe-Signature` header (route is mounted before `express.json()`).
- Handles:
  - `checkout.session.completed` with `payment_status: "paid"` → record payment, mark booking paid.
  - `checkout.session.async_payment_succeeded` → same.
- `checkout.session.completed` with unpaid status returns `200 { received: true, pending: true }` and changes nothing.
- Other event types return `200 { received: true, ignored: true }`.
- Invalid/missing signature → `400`; missing webhook secret → `503`.
- Verifies session `mode === "payment"`, `amount_total` equals the booking's `finalAmount` in cents, and `currency` equals `STRIPE_CURRENCY`; otherwise `400` and no payment is recorded.
- Idempotent: replaying the same event, the same payment intent/session, or a second session for the same booking returns `200 { received: true, duplicate: true }` and keeps exactly one payment record.
- Booking `paymentStatus` becomes `"paid"`.

**`GET /api/payments/my-payments`** query: `page`, `limit`.

- Customer → payments where `customerEmail` is their email.
- Technician → payments where `technicianEmail` is their email.
- Admin → all payments (use `/api/admin/payments` for filters).

---

### Admin — `/api/admin`

Every route under `/api/admin` requires authentication **and** the `admin` role (`401` unauthenticated, `403` non-admin).

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/admin/stats` | Dashboard statistics. |
| `GET` | `/api/admin/users` | List/search users (`page`, `limit`, `role`, `search`). |
| `PATCH` | `/api/admin/users/:id/role` | Change user role. |
| `GET` | `/api/admin/services` | List/filter all services regardless of approval state. |
| `PATCH` | `/api/admin/services/:id/approval` | Approve/reject a service. |
| `GET` | `/api/admin/bookings` | List/filter all bookings. |
| `GET` | `/api/admin/payments` | List/filter all payments. |

**`GET /api/admin/stats`** response `data`:

```json
{
  "totalUsers": 5,
  "totalTechnicians": 2,
  "totalCustomers": 2,
  "totalAdmins": 1,
  "totalServices": 2,
  "pendingServices": 0,
  "totalBookings": 4,
  "completedBookings": 2,
  "totalPaidRevenue": 45.5,
  "currency": "usd"
}
```

`totalPaidRevenue` is the sum of `amount` across payments with `status: "succeeded"`.

**`GET /api/admin/services`** query: `page`, `limit`, `approvalStatus` (`pending|approved|rejected`), `category`, `search` (title, description, category, technician name/email), `sort`.

**`GET /api/admin/bookings`** query: `page`, `limit`, `status` (all six statuses), `paymentStatus` (`unpaid|paid`), `search` (customer email, technician email, service title, customer name, technician name).

**`GET /api/admin/payments`** query: `page`, `limit`, `status`, `customerEmail`, `technicianEmail`, `bookingId`.

---

## Data Model

The application uses **exactly four application collections**: `users`, `services`, `bookings`, `payments`. BetterAuth additionally manages its own infrastructure collections (such as `accounts`, `sessions`, `verifications` and JWT key material) in the same database; they are separate from the four application collections.

### `users`

Owned jointly with BetterAuth (`usePlural: true` maps BetterAuth's `user` model to `users`).

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Returned as `id` in API responses. |
| `name` | string | Required. |
| `email` | string | Unique, lowercase. |
| `emailVerified` | boolean | Managed by BetterAuth. |
| `image` | string \| null | Optional avatar URL. |
| `role` | `"customer" \| "technician" \| "admin"` | Default `customer`. Server-controlled. |
| `phone`, `area`, `bio` | string | Optional profile fields. |
| `createdAt`, `updatedAt` | Date | Managed by BetterAuth. |

Passwords live in BetterAuth's `accounts` collection, never in `users`. API responses never return password/account data.

### `services`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `title`, `description`, `category` | string | Validated/sanitized. |
| `image` | string | HTTPS URL (ImgBB). |
| `price` | number | Starting price, > 0. |
| `technicianEmail`, `technicianName`, `technicianImage` | string | Server-owned snapshot of the creating technician. |
| `approvalStatus` | `"pending" \| "approved" \| "rejected"` | Starts `pending`; edits reset to `pending`. |
| `createdAt`, `updatedAt` | Date | |

### `bookings`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `serviceId` | ObjectId | References `services._id`. |
| `serviceTitle`, `serviceImage` | string | Snapshot at booking time. |
| `customerName`, `customerEmail` | string | From authenticated customer. |
| `technicianName`, `technicianEmail` | string | From the service at booking time. |
| `phone`, `address` | string | Service location/contact. |
| `preferredDate` | Date | Requested visit date. |
| `problemDescription` | string | |
| `status` | string | `requested`, `accepted`, `in-progress`, `completed`, `rejected`, `cancelled`. |
| `isActive` | boolean | `true` while status is `requested`/`accepted`/`in-progress`; drives the unique partial index. |
| `paymentStatus` | `"unpaid" \| "paid"` | Only the verified webhook sets `paid`. |
| `finalAmount` | number \| null | Set by the technician on completion; null before. |
| `createdAt`, `updatedAt` | Date | |

### `payments`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `bookingId` | ObjectId | Unique — one successful payment per booking. |
| `customerEmail`, `technicianEmail` | string | For history scoping. |
| `transactionId` | string | Stripe PaymentIntent id (or Checkout Session id if no PaymentIntent). Unique. |
| `amount` | number | Decimal amount (e.g. `45.5`). |
| `currency` | string | Lowercase ISO code. |
| `status` | `"succeeded"` | |
| `paymentMethod` | string | e.g. `card`. |
| `stripeEventId` | string | Unique — idempotency across webhook retries. |
| `createdAt` | Date | |

### Indexes created at startup

- `users`: unique `email`; `{ role, createdAt }`.
- `services`: `{ approvalStatus, createdAt }`; `{ category, approvalStatus, createdAt }`; `{ technicianEmail, createdAt }`; `{ approvalStatus, price }`.
- `bookings`: `{ customerEmail, createdAt }`; `{ technicianEmail, status, createdAt }`; `{ serviceId, status }`; `{ status, createdAt }`; `{ paymentStatus, createdAt }`; **unique partial** `{ customerEmail, serviceId }` where `{ isActive: true }` (`bookings_active_unique`).
- `payments`: unique `stripeEventId`; unique `transactionId`; unique `bookingId`; `{ customerEmail, createdAt }`; `{ technicianEmail, createdAt }`; `{ status, createdAt }`.

> The partial index uses a boolean `isActive` flag rather than `$in`/`$or`, because MongoDB 4.4 does not allow those operators in `partialFilterExpression`. When upgrading an existing database that already has bookings created by an older version, backfill `isActive` first:
>
> ```js
> db.bookings.updateMany(
>   { isActive: { $exists: false } },
>   [{ $set: { isActive: { $in: ["$status", ["requested", "accepted", "in-progress"]] } } }]
> );
> ```

---

## Business Rules

### Booking status flow

```text
                 ┌────────────► rejected   (technician, from requested)
requested ───────┤
   │             ├────────────► cancelled  (customer, only while requested)
   │             └────────────► accepted   (technician)
   │                               │
   │                               ▼
   │                          in-progress  (technician)
   │                               │
   │                               ▼
   │                          completed    (technician, finalAmount required)
   │
   └─ completed / rejected / cancelled are terminal
```

- Active statuses (`requested`, `accepted`, `in-progress`) block duplicate requests for the same customer + service and block service deletion.
- Once a booking reaches a terminal state, the customer may book the same service again.
- Payment is possible only after `completed` and before payment is recorded.

### Service approval

- `POST` → `pending`.
- `PATCH` by owner → resets to `pending` even if previously approved.
- Only admins change `approvalStatus` to `approved` or `rejected`.
- Public list/detail only expose `approved` services; unapproved services are `404` publicly and can only be seen by their owner (via `my-services`) or admins.

### Ownership keys

Services, bookings and payments are linked by **normalized lowercase email** snapshots (`technicianEmail`, `customerEmail`). Because of this, changing a user's email is blocked by both the API and the BetterAuth database hook; otherwise historical ownership records would break. Changing a user's **role** does not break these links.

---

## Payments (Stripe)

### Setup

1. Create a Stripe account and open **Developers → API keys**.
2. Put the secret key (`sk_test_...`) in `STRIPE_SECRET_KEY`.
3. Create a webhook endpoint (dashboard) or use the Stripe CLI (local development) for:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
4. Put the signing secret (`whsec_...`) in `STRIPE_WEBHOOK_SECRET`.

### Local webhook testing with Stripe CLI

```bash
stripe login
stripe listen --forward-to http://localhost:5000/api/payments/webhook
# Copy the printed whsec_... into STRIPE_WEBHOOK_SECRET and restart the server.
```

### Flow

1. Technician completes the repair and sets `finalAmount` via `PATCH /api/bookings/:id/status`.
2. Customer calls `POST /api/payments/create-checkout-session` with `{ bookingId }`.
3. Server creates a Stripe Checkout Session using the stored `finalAmount` and returns its URL; the customer is redirected to Stripe.
4. After payment, Stripe sends a signed webhook to `POST /api/payments/webhook`.
5. Server verifies the signature against the raw body, checks session mode/status/amount/currency, records the payment idempotently, and marks the booking `paymentStatus: "paid"`.

> Never mark a booking paid based on the browser's success redirect. Only the verified webhook changes payment state.

### Idempotency and concurrency

- Unique indexes on `payments.stripeEventId`, `payments.transactionId` and `payments.bookingId`.
- The payment insert + booking update run in a MongoDB transaction when the deployment supports it (replica set, e.g. Atlas).
- On standalone MongoDB (no transactions), the same writes run without a session; unique indexes guarantee at most one payment record and the handler acknowledges duplicates safely. This is the path exercised by the automated tests.

---

## Image Uploads (ImgBB)

`POST /api/services/upload-image` — technician only.

Two accepted formats:

1. **Multipart form-data** with field name `image`:

   ```bash
   curl -X POST http://localhost:5000/api/services/upload-image \
     -H "Authorization: Bearer $TECH_TOKEN" \
     -F "image=@C:/path/to/photo.jpg"
   ```

2. **JSON base64 data URL** in `{ "image": "data:image/png;base64,..." }`. The JSON body limit is automatically sized for `MAX_IMAGE_SIZE_MB` plus base64 overhead.

Validation:

- Maximum size: `MAX_IMAGE_SIZE_MB` (default 5 MB). Too large → `413` for JSON or `400` (`Image is too large...`) from Multer.
- Real file type is detected from magic bytes (client MIME type is ignored): JPEG, PNG, GIF, WebP only.
- `IMGBB_API_KEY` never leaves the server. If missing → `503`.

Success `201`:

```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "url": "https://i.ibb.co/...",
    "displayUrl": "https://ibb.co/...",
    "width": 1200,
    "height": 800,
    "size": 123456,
    "mimeType": "image/jpeg"
  }
}
```

Upstream timeout → `504`; other ImgBB errors → `502`.

---

## Security

- **Helmet** security headers; `x-powered-by` disabled.
- **CORS** allow-list from `CLIENT_URL` + `ALLOWED_ORIGINS`, credentials enabled. Requests without an `Origin` header (server-to-server, curl, Stripe) are allowed.
- **Authentication**
  - Passwords hashed by BetterAuth (scrypt), min 8 / max 128 chars, stored only in `accounts`.
  - Session cookies: `httpOnly`; `secure` + `sameSite: "none"` in production (requires HTTPS), `sameSite: "lax"` in development.
  - JWTs: 15 minute expiry, signed via JWKS.
  - BetterAuth's built-in rate limiter is enabled outside tests.
- **Authorization**
  - `authorizeRoles(...)` on every role-restricted route.
  - Ownership checks in controllers for services, bookings and payments.
  - Roles refreshed from MongoDB on every request.
  - Public sign-up hook rejects `admin`; BetterAuth update hook rejects any `role`, `email` or `emailVerified` change; profile endpoint rejects unknown fields.
  - Admins cannot change their own role; the last admin cannot be demoted.
- **Input handling**
  - Zod strict schemas reject unexpected fields (mass-assignment protection).
  - Strings sanitized for control characters/whitespace; regex search input escaped before use.
  - `sanitizeRequest` rejects JSON body keys starting with `$`, containing `.`, or matching `__proto__`/`prototype`/`constructor`.
  - Query/params stored in `req.validated` (Express 5 `req.query` is read-only).
- **Payments**: server-derived amounts; raw-body Stripe signature verification; amount/currency cross-check; webhook idempotency; HTTPS success/cancel URLs derived from `CLIENT_URL`.
- **Errors**: unexpected errors return a generic `500` message; details are logged server-side only. Malformed JSON → `400`; oversized body → `413`.
- **Uploads**: memory storage only (no local disk writes); magic-byte detection; size and count limits.

---

## Testing

```bash
npm test          # run once
npm run test:watch
```

- **Framework:** Vitest 5 + Supertest 7 + `mongodb-memory-server` 12 (MongoDB 4.4.29 binary).
- **Current status:** **50 tests, all passing** (latest run on Node 26.13.0, Windows).
- Tests import the real app, initialize BetterAuth against the in-memory MongoDB, sign up real users through `/api/auth/sign-up/email`, and exercise endpoints over HTTP.
- **What the tests cover:**
  - Root, health (connected + disconnected), security headers, JSON 404, malformed JSON.
  - BetterAuth sign-up/sign-in, duplicate email, invalid credentials, rejected admin self-registration, default/customer/technician roles.
  - Shared plural `users` collection and separate `accounts`/`sessions` collections; no passwords in `users`.
  - Profile updates, mass-assignment rejection, blocked self-promotion via profile and BetterAuth update endpoints, blocked email changes.
  - JWT issuance via `/api/auth/token`, Bearer authentication, tampered/malformed token rejection.
  - 401/403/400/404 behavior for unknown/invalid IDs and role guards.
  - Service creation (pending), public visibility, admin-only approval, search/filter/sort/pagination, owner-only update with approval reset, owner-only delete, delete blocked by active bookings.
  - ImgBB upload validation (bad base64, missing image, wrong role) + success with mocked HTTP call.
  - Booking creation by customers only, unapproved-service rejection, strict input validation, server-owned fields, ownership visibility, status transition graph, `finalAmount` rules, cancellation rules, duplicate active booking prevention, rebooking after cancellation, service deletion blocked by active booking.
  - Checkout eligibility (completed/owned/role/extra fields rejected), amount taken from `booking.finalAmount` (Stripe API call mocked), missing/invalid webhook signature, valid signed webhook persistence, idempotent replays (same event, same PaymentIntent, second session for same booking), ignored events, unpaid sessions, amount mismatch.
  - Payment history scoping by role; admin stats accuracy; admin user/service/booking/payment listings and filters; role changes with self-change/invalid-role/non-admin protections.
  - Server lifecycle: real `startServer` on an ephemeral port, graceful shutdown closing the DB.

**Not covered by automated tests (requires real credentials):**

- Live Stripe Checkout API calls and real Stripe webhook delivery (the Stripe SDK call that creates a Checkout Session is mocked; webhook signatures are generated with the real Stripe library and verified by the real handler).
- Live ImgBB uploads (the `fetch` call to ImgBB is mocked).
- A real MongoDB Atlas connection and the transactional webhook path (the in-memory standalone server uses the non-transactional fallback).

---

## Deployment Notes

- **Node 20+** is required.
- **Environment:** set `NODE_ENV=production`; startup validation then requires `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `IMGBB_API_KEY`. Set `BETTER_AUTH_URL` to the public HTTPS API URL, `CLIENT_URL` to the public HTTPS frontend URL, and `TRUST_PROXY=true` if TLS terminates at a reverse proxy/load balancer.
- **HTTPS** is required in production for `secure` + `sameSite=none` session cookies when the frontend and backend are on different sites.
- **Database:** MongoDB Atlas (replica set) is recommended so webhook writes are transactional. Standalone MongoDB works via the automatic fallback; uniqueness is still enforced by indexes.
- **Stripe webhook endpoint:** `https://<api-host>/api/payments/webhook`, subscribed to `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Put the endpoint's signing secret in `STRIPE_WEBHOOK_SECRET`.
- **Frontend pages:** the backend redirects Stripe to `${CLIENT_URL}/payment/success` and `${CLIENT_URL}/payment/cancel`; the frontend must implement those routes (they are not part of this repository's backend changes).
- **Admin bootstrap:** register normally, then update the role directly in MongoDB once (see [Creating the first admin](#creating-the-first-admin)).
- **Health check:** use `GET /api/health` (returns `200` only when MongoDB responds to `ping`; `503` otherwise).
- **Graceful shutdown:** `server.js` handles `SIGINT`, `SIGTERM`, `unhandledRejection` and `uncaughtException`, stops accepting requests, closes MongoDB, and forces exit after 10 seconds if needed.
- **No deployment was performed as part of this work** — there are no real credentials or hosting configuration in this repository.

---

## Troubleshooting

| Symptom | Cause / Fix |
| --- | --- |
| Startup error: `Invalid environment configuration -> BETTER_AUTH_SECRET...` | Set a 32+ character secret in `.env`. |
| Startup error: `DATABASE_URL is required` | Set `DATABASE_URL` or `MONGODB_URI`. |
| `503` from checkout / webhook / upload | The corresponding key (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `IMGBB_API_KEY`) is empty. |
| `Origin not allowed by CORS policy` | Add the frontend origin to `CLIENT_URL` or `ALLOWED_ORIGINS`. For BetterAuth calls, include the matching `Origin` header and add it to `ALLOWED_ORIGINS` if it differs from `CLIENT_URL`. |
| `401` with a JWT | Tokens expire after 15 minutes; get a fresh one from `/api/auth/token` using a valid session cookie. |
| `Failed to decrypt private key` on session checks | The `jwkss` signing key was encrypted with a previous `BETTER_AUTH_SECRET`. Restore the old secret, or delete the `jwkss` documents (this only invalidates outstanding JWTs; cookie sessions keep working) and restart. If several deployments share one database, they must use the same secret. |
| `400 Invalid Stripe webhook signature` | Wrong `STRIPE_WEBHOOK_SECRET`, or a proxy/body parser altered the raw body. The webhook route is registered before `express.json()`, so do not move it. |
| First `npm test` hangs while downloading MongoDB | `mongodb-memory-server` is downloading the ~278 MB binary. Ensure network access to `fastdl.mongodb.org`; the binary is cached after the first run. |
| `transactions: not supported` log in development | You are using a standalone MongoDB. Everything works; webhook writes use the non-transactional fallback protected by unique indexes. |
| Service is not visible publicly after creation/edit | It is `pending`; an admin must approve it. |

---

## Credentials You Must Provide

The implementation is complete without live credentials, but the following values must be supplied in `.env` before using the real integrations:

1. **MongoDB connection string** — `DATABASE_URL` (or `MONGODB_URI`). Local `mongodb://127.0.0.1:27017/fixmate` or an Atlas SRV URI (replace the placeholder `fixmate_user:YOUR_PASSWORD` in the current `.env`).
2. **`BETTER_AUTH_SECRET`** — generate a random 32+ character value (do not reuse the placeholder).
3. **`BETTER_AUTH_URL`** — this backend's public URL (`http://localhost:5000` locally).
4. **`CLIENT_URL`** — your frontend origin (`http://localhost:3000` locally).
5. **`STRIPE_SECRET_KEY`** — from Stripe Dashboard → Developers → API keys (`sk_test_...` or `sk_live_...`).
6. **`STRIPE_WEBHOOK_SECRET`** — from the Stripe webhook endpoint or `stripe listen` (`whsec_...`).
7. **`IMGBB_API_KEY`** — from https://api.imgbb.com/.
8. Optional: `ALLOWED_ORIGINS`, `STRIPE_CURRENCY`, `MAX_IMAGE_SIZE_MB`, `TRUST_PROXY`, `DB_NAME`.

After setting them, verify with:

```bash
npm test
npm run dev
curl http://localhost:5000/api/health
```

---

## Known Limitations / Next Steps

- No frontend changes were made; the Next.js client does not yet consume these APIs or provide `/payment/success` and `/payment/cancel` pages.
- General API rate limiting (beyond BetterAuth's auth endpoint limiter) is not implemented; add a reverse-proxy or Express rate limiter for public deployments.
- Email verification/password reset emails are disabled (`requireEmailVerification: false`, no email provider configured).
- Payment refunds, technician payouts and multiple payments per booking are not modeled.
- Live Stripe Checkout creation, live ImgBB uploads and Atlas transactional writes should be verified once real credentials are configured.
