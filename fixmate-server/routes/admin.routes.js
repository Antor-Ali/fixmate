import { Router } from "express";
import {
  getDashboardStats,
  listAllBookings,
  listAllPayments,
  listAllServices,
} from "../controllers/admin.controller.js";
import {
  listUsers,
  updateUserRole,
} from "../controllers/user.controller.js";
import { updateServiceApproval } from "../controllers/service.controller.js";
import { authenticateUser } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.js";
import {
  adminBookingsQuerySchema,
  adminServicesQuerySchema,
  adminUsersQuerySchema,
} from "../validators/admin.validator.js";
import { adminPaymentsQuerySchema } from "../validators/payment.validator.js";
import {
  updateUserRoleSchema,
  userIdParamsSchema,
} from "../validators/user.validator.js";
import {
  serviceApprovalSchema,
  serviceIdParamsSchema,
} from "../validators/service.validator.js";

const router = Router();

// Every admin route requires a verified session/JWT and the admin role.
router.use(authenticateUser, authorizeRoles("admin"));

router.get("/stats", getDashboardStats);

router.get("/users", validateQuery(adminUsersQuerySchema), listUsers);
router.patch(
  "/users/:id/role",
  validateParams(userIdParamsSchema),
  validateBody(updateUserRoleSchema),
  updateUserRole,
);

router.get("/services", validateQuery(adminServicesQuerySchema), listAllServices);
router.patch(
  "/services/:id/approval",
  validateParams(serviceIdParamsSchema),
  validateBody(serviceApprovalSchema),
  updateServiceApproval,
);

router.get("/bookings", validateQuery(adminBookingsQuerySchema), listAllBookings);
router.get("/payments", validateQuery(adminPaymentsQuerySchema), listAllPayments);

export default router;
