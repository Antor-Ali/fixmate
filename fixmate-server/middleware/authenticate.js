import { fromNodeHeaders } from "better-auth/node";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { toAuthUser } from "../utils/helpers.js";
import { getJwtUser, getSessionUser } from "../services/auth.service.js";

/**
 * Authentication supports both BetterAuth mechanisms:
 *
 *  1. Authorization: Bearer <BetterAuth JWT>  (cross-origin API clients)
 *  2. BetterAuth session cookie                (browser same-site clients)
 *
 * An invalid Bearer token is rejected even if a valid cookie also exists, so
 * clients cannot silently fall back to a different identity.
 */
export const authenticateUser = asyncHandler(async (req, _res, next) => {
  const authorization = req.get("authorization");
  let userDoc;

  if (authorization) {
    const [scheme, token] = authorization.split(" ");
    if (!/^Bearer$/i.test(scheme || "") || !token) {
      throw ApiError.unauthorized("Invalid Authorization header");
    }
    userDoc = await getJwtUser(token);
    if (!userDoc) throw ApiError.unauthorized("Invalid or expired token");
    req.authType = "jwt";
  } else {
    userDoc = await getSessionUser(fromNodeHeaders(req.headers));
    if (!userDoc) throw ApiError.unauthorized("Authentication required");
    req.authType = "session";
  }

  req.userDoc = userDoc;
  req.user = toAuthUser(userDoc);
  next();
});
