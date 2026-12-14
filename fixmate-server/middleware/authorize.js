import { ApiError } from "../utils/ApiError.js";

/**
 * Role-based authorization. Must run after authenticateUser.
 * Usage: router.get("/", authenticateUser, authorizeRoles("admin"), handler)
 */
export const authorizeRoles =
  (...allowedRoles) =>
  (req, _res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `This action requires one of these roles: ${allowedRoles.join(", ")}`,
        ),
      );
    }
    return next();
  };
