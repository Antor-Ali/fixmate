import { Router } from "express";
import {
  createService,
  deleteService,
  getServiceById,
  listMyServices,
  listServices,
  updateService,
  updateServiceApproval,
  uploadServiceImage,
} from "../controllers/service.controller.js";
import { authenticateUser } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.js";
import { serviceImageUpload } from "../middleware/upload.js";
import {
  createServiceSchema,
  myServicesQuerySchema,
  serviceApprovalSchema,
  serviceIdParamsSchema,
  serviceListQuerySchema,
  updateServiceSchema,
} from "../validators/service.validator.js";

const router = Router();

// Public catalogue.
router.get("/", validateQuery(serviceListQuerySchema), listServices);

// Technician-only management routes must come before /:id.
router.get(
  "/technician/my-services",
  authenticateUser,
  authorizeRoles("technician"),
  validateQuery(myServicesQuerySchema),
  listMyServices,
);

router.post(
  "/upload-image",
  authenticateUser,
  authorizeRoles("technician"),
  serviceImageUpload,
  uploadServiceImage,
);

router.post(
  "/",
  authenticateUser,
  authorizeRoles("technician"),
  validateBody(createServiceSchema),
  createService,
);

router.get(
  "/:id",
  validateParams(serviceIdParamsSchema),
  getServiceById,
);

router.patch(
  "/:id",
  authenticateUser,
  authorizeRoles("technician"),
  validateParams(serviceIdParamsSchema),
  validateBody(updateServiceSchema),
  updateService,
);

router.delete(
  "/:id",
  authenticateUser,
  authorizeRoles("technician"),
  validateParams(serviceIdParamsSchema),
  deleteService,
);

router.patch(
  "/:id/approval",
  authenticateUser,
  authorizeRoles("admin"),
  validateParams(serviceIdParamsSchema),
  validateBody(serviceApprovalSchema),
  updateServiceApproval,
);

export default router;
