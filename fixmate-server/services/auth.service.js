import { ObjectId } from "mongodb";
import { getAuth } from "../config/auth.js";
import { getDB } from "../config/db.js";
import { isValidObjectId } from "../utils/helpers.js";

/**
 * Load the application user document from the shared `users` collection.
 * Roles are always read from the database, so admin role changes take effect
 * immediately even if an old JWT still contains the previous role.
 */
export async function findUserById(id) {
  if (!id) return null;
  const collection = getDB().collection("users");
  const query = isValidObjectId(id) ? { _id: new ObjectId(id) } : { _id: id };
  return collection.findOne(query);
}

/** Resolve a BetterAuth cookie session to a fresh user document. */
export async function getSessionUser(headers) {
  const result = await getAuth().api.getSession({ headers });
  if (!result?.user?.id) return null;
  return findUserById(result.user.id);
}

/**
 * Verify a BetterAuth JWT (signed with the plugin's JWKS keys) and resolve the
 * user. Invalid, expired or tampered tokens return null.
 */
export async function getJwtUser(token) {
  try {
    const result = await getAuth().api.verifyJWT({ body: { token } });
    const payload = result?.payload ?? result;
    if (!payload?.sub) return null;
    return findUserById(payload.sub);
  } catch {
    return null;
  }
}
