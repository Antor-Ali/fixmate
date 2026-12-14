import { Router } from "express";
import {
  cancelBooking,
  createBooking,
  getBookingById,
  listMyBookings,
  listTechnicianRequests,
  updateBookingStatus,
} from "../controllers/booking.controller.js";
import { authenticateUser } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.js";
import {
  bookingIdParamsSchema,
  bookingListQuerySchema,
  bookingStatusUpdateSchema,
  createBookingSchema,
} from "../validators/booking.validator.js";

const router = Router();

router.post(
  "/",
  authenticateUser,
  authorizeRoles("customer"),
  validateBody(createBookingSchema),
  createBooking,
);

router.get(
  "/my-bookings",
  authenticateUser,
  authorizeRoles("customer"),
  validateQuery(bookingListQuerySchema),
  listMyBookings,
);

router.get(
  "/technician/requests",
  authenticateUser,
  authorizeRoles("technician"),
  validateQuery(bookingListQuerySchema),
  listTechnicianRequests,
);

router.get(
  "/:id",
  authenticateUser,
  validateParams(bookingIdParamsSchema),
  getBookingById,
);

router.patch(
  "/:id/status",
  authenticateUser,
  authorizeRoles("technician"),
  validateParams(bookingIdParamsSchema),
  validateBody(bookingStatusUpdateSchema),
  updateBookingStatus,
);

router.patch(
  "/:id/cancel",
  authenticateUser,
  authorizeRoles("customer"),
  validateParams(bookingIdParamsSchema),
  cancelBooking,
);

export default router;
