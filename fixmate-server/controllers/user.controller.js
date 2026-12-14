import { getDB } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import {
  buildPagination,
  sendList,
  sendSuccess,
} from "../utils/response.js";
import {
  escapeRegex,
  normalizeEmail,
  serializeUser,
  toObjectId,
} from "../utils/helpers.js";

const users = () => getDB().collection("users");

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, serializeUser(req.userDoc));
});

/**
 * Only profile fields are accepted (enforced by Zod strict schema).
 * role/email can never be changed here, so a customer cannot promote itself.
 */
export const updateMe = asyncHandler(async (req, res) => {
  const updates = req.body;
  const set = { ...updates, updatedAt: new Date() };

  const updated = await users().findOneAndUpdate(
    { _id: req.userDoc._id },
    { $set: set },
    { returnDocument: "after" },
  );

  if (!updated) throw ApiError.notFound("User not found");

  return sendSuccess(res, serializeUser(updated), {
    message: "Profile updated successfully",
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, role, search } = req.validated.query;
  const filter = {};

  if (role) filter.role = role;
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }, { area: regex }];
  }

  const total = await users().countDocuments(filter);
  const docs = await users()
    .find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray();

  return sendList(
    res,
    docs.map(serializeUser),
    buildPagination(page, limit, total),
  );
});

export const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const user = await users().findOne({ _id: toObjectId(id, "user id") });
  if (!user) throw ApiError.notFound("User not found");
  return sendSuccess(res, serializeUser(user));
});

/**
 * Admin-only role management.
 * - A user can never promote themselves through profile endpoints.
 * - Admins cannot change their own role (prevents accidental lockout).
 * - The last remaining admin cannot be demoted.
 */
export const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const { role } = req.body;
  const userId = toObjectId(id, "user id");

  const target = await users().findOne({ _id: userId });
  if (!target) throw ApiError.notFound("User not found");

  if (normalizeEmail(target.email) === normalizeEmail(req.user.email)) {
    throw ApiError.badRequest("You cannot change your own role");
  }

  if (target.role === role) {
    return sendSuccess(res, serializeUser(target), {
      message: `User already has the ${role} role`,
    });
  }

  if (target.role === "admin" && role !== "admin") {
    const adminCount = await users().countDocuments({ role: "admin" });
    if (adminCount <= 1) {
      throw ApiError.conflict("Cannot demote the last admin account");
    }
  }

  const updated = await users().findOneAndUpdate(
    { _id: userId },
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after" },
  );

  return sendSuccess(res, serializeUser(updated), {
    message: `User role updated to ${role}`,
  });
});
