import { getDB } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { buildPagination, sendList, sendSuccess } from "../utils/response.js";
import {
  ACTIVE_BOOKING_STATUSES,
  escapeRegex,
  normalizeEmail,
  serializeService,
  SERVICE_SORTS,
  toObjectId,
} from "../utils/helpers.js";
import {
  decodeBase64Image,
  uploadImageToImgbb,
} from "../services/imgbb.service.js";

const services = () => getDB().collection("services");
const bookings = () => getDB().collection("bookings");

function buildPublicServiceFilter(query) {
  const { search, category } = query;
  const filter = { approvalStatus: "approved" };

  if (category) {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: regex }, { description: regex }, { category: regex }, { technicianName: regex }];
  }
  return filter;
}

/**
 * Technicians create services; the server owns the technician identity and
 * always forces `pending` approval. Price/image are validated by Zod.
 */
export const createService = asyncHandler(async (req, res) => {
  const now = new Date();
  const doc = {
    ...req.body,
    technicianEmail: normalizeEmail(req.user.email),
    technicianName: req.user.name,
    technicianImage: req.user.image || "",
    approvalStatus: "pending",
    createdAt: now,
    updatedAt: now,
  };

  const result = await services().insertOne(doc);
  return sendSuccess(
    res,
    serializeService({ ...doc, _id: result.insertedId }),
    {
      status: 201,
      message: "Service created and submitted for admin approval",
    },
  );
});

/** Public catalogue: approved services only. */
export const listServices = asyncHandler(async (req, res) => {
  const { page, limit, sort } = req.validated.query;
  const filter = buildPublicServiceFilter(req.validated.query);

  const total = await services().countDocuments(filter);
  const docs = await services()
    .find(filter)
    .sort(SERVICE_SORTS[sort])
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray();

  return sendList(
    res,
    docs.map(serializeService),
    buildPagination(page, limit, total),
  );
});

export const getServiceById = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const service = await services().findOne({
    _id: toObjectId(id, "service id"),
    approvalStatus: "approved",
  });
  if (!service) throw ApiError.notFound("Service not found");
  return sendSuccess(res, serializeService(service));
});

export const listMyServices = asyncHandler(async (req, res) => {
  const { page, limit, sort, approvalStatus, search, category } = req.validated.query;
  const filter = { technicianEmail: normalizeEmail(req.user.email) };

  if (approvalStatus) filter.approvalStatus = approvalStatus;
  if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
  }

  const total = await services().countDocuments(filter);
  const docs = await services()
    .find(filter)
    .sort(SERVICE_SORTS[sort])
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray();

  return sendList(
    res,
    docs.map(serializeService),
    buildPagination(page, limit, total),
  );
});

/**
 * Editing a service sends it back to `pending`. This prevents an approved
 * service from being changed after approval without admin review.
 */
export const updateService = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const serviceId = toObjectId(id, "service id");
  const email = normalizeEmail(req.user.email);

  const existing = await services().findOne({ _id: serviceId });
  if (!existing) throw ApiError.notFound("Service not found");
  if (normalizeEmail(existing.technicianEmail) !== email) {
    throw ApiError.forbidden("You can only update your own services");
  }

  const updated = await services().findOneAndUpdate(
    { _id: serviceId, technicianEmail: email },
    {
      $set: {
        ...req.body,
        approvalStatus: "pending",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) throw ApiError.notFound("Service not found");
  return sendSuccess(res, serializeService(updated), {
    message: "Service updated and submitted for admin approval",
  });
});

export const deleteService = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const serviceId = toObjectId(id, "service id");
  const email = normalizeEmail(req.user.email);

  const existing = await services().findOne({ _id: serviceId });
  if (!existing) throw ApiError.notFound("Service not found");
  if (normalizeEmail(existing.technicianEmail) !== email) {
    throw ApiError.forbidden("You can only delete your own services");
  }

  const activeBookings = await bookings().countDocuments({
    serviceId,
    status: { $in: [...ACTIVE_BOOKING_STATUSES] },
  });
  if (activeBookings > 0) {
    throw ApiError.conflict(
      "Cannot delete a service that has active bookings. Complete or cancel them first.",
    );
  }

  await services().deleteOne({ _id: serviceId, technicianEmail: email });
  return sendSuccess(res, { id }, { message: "Service deleted successfully" });
});

export const updateServiceApproval = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const { approvalStatus } = req.body;
  const serviceId = toObjectId(id, "service id");

  const updated = await services().findOneAndUpdate(
    { _id: serviceId },
    { $set: { approvalStatus, updatedAt: new Date() } },
    { returnDocument: "after" },
  );

  if (!updated) throw ApiError.notFound("Service not found");
  return sendSuccess(res, serializeService(updated), {
    message: `Service ${approvalStatus}`,
  });
});

/**
 * Uploads are accepted either as multipart `image` (memory storage) or as a
 * JSON base64 data URL in `image`. Nothing is written to the local disk.
 */
export const uploadServiceImage = asyncHandler(async (req, res) => {
  const buffer = req.file?.buffer || decodeBase64Image(req.body?.image);
  const uploaded = await uploadImageToImgbb(buffer);
  return sendSuccess(res, uploaded, {
    status: 201,
    message: "Image uploaded successfully",
  });
});
