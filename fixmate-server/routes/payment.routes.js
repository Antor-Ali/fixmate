import { Router } from "express";
import {
  createCheckoutSession,
  listMyPayments,
} from "../controllers/payment.controller.js";
import { authenticateUser } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import { validateBody, validateQuery } from "../middleware/validate.js";
import {
  createCheckoutSessionSchema,
  myPaymentsQuerySchema,
} from "../validators/payment.validator.js";

const router = Router();

// NOTE: POST /api/payments/webhook is registered directly in app.js, before
// express.json(), because Stripe signature verification needs the raw body.

router.post(
  "/create-checkout-session",
  authenticateUser,
  authorizeRoles("customer"),
  validateBody(createCheckoutSessionSchema),
  createCheckoutSession,
);

router.get(
  "/my-payments",
  authenticateUser,
  authorizeRoles("customer", "technician", "admin"),
  validateQuery(myPaymentsQuerySchema),
  listMyPayments,
);

export default router;
