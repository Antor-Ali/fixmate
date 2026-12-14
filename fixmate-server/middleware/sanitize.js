import { ApiError } from "../utils/ApiError.js";

const FORBIDDEN_KEYS = new Set(["__proto__", "prototype", "constructor"]);

function containsDangerousKeys(value, depth = 0) {
  if (depth > 20 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some((item) => containsDangerousKeys(item, depth + 1));
  }
  for (const [key, child] of Object.entries(value)) {
    if (key.startsWith("$") || key.includes(".") || FORBIDDEN_KEYS.has(key)) {
      return true;
    }
    if (containsDangerousKeys(child, depth + 1)) return true;
  }
  return false;
}

/**
 * Reject Mongo operator/prototype-pollution keys in parsed JSON bodies.
 * Controllers also construct queries field-by-field, so this is defense in depth.
 */
export function sanitizeRequest(req, _res, next) {
  if (req.body && containsDangerousKeys(req.body)) {
    return next(ApiError.badRequest("Request body contains forbidden keys"));
  }
  return next();
}
