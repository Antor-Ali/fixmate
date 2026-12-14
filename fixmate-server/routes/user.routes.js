import { Router } from "express";
import {
  getMe,
  getUserById,
  listUsers,
  updateMe,
  updateUserRole,
} from "../controllers/user.controller.js";
import { authenticateUser } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.js";
import {
  listUsersQuerySchema,
  updateProfileSchema,
  updateUserRoleSchema,
  userIdParamsSchema,
} from "../validators/user.validator.js";

const router = Router();

router.get("/me", authenticateUser, getMe);
router.patch(
  "/me",
  authenticateUser,
  validateBody(updateProfileSchema),
  updateMe,
);

// Admin user management (also mirrored under /api/admin/users).
router.get(
  "/",
  authenticateUser,
  authorizeRoles("admin"),
  validateQuery(listUsersQuerySchema),
  listUsers,
);
router.get(
  "/:id",
  authenticateUser,
  authorizeRoles("admin"),
  validateParams(userIdParamsSchema),
  getUserById,
);
router.patch(
  "/:id/role",
  authenticateUser,
  authorizeRoles("admin"),
  validateParams(userIdParamsSchema),
  validateBody(updateUserRoleSchema),
  updateUserRole,
);

export default router;
