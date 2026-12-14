import { ApiError } from "../utils/ApiError.js";

const formatIssues = (issues) =>
  issues.map((issue) => ({
    field: issue.path?.join(".") || "request",
    message: issue.message,
  }));

function parse(schema, value) {
  const result = schema.safeParse(value ?? {});
  if (!result.success) {
    throw new ApiError(400, "Validation failed", formatIssues(result.error.issues));
  }
  return result.data;
}

export const validateBody = (schema) => (req, _res, next) => {
  req.body = parse(schema, req.body);
  next();
};

/**
 * Express 5 makes req.query a read-only getter, so validated query values are
 * stored in req.validated.query instead of being written back.
 */
export const validateQuery = (schema) => (req, _res, next) => {
  req.validated = {
    ...(req.validated || {}),
    query: parse(schema, req.query),
  };
  next();
};

export const validateParams = (schema) => (req, _res, next) => {
  req.validated = {
    ...(req.validated || {}),
    params: parse(schema, req.params),
  };
  next();
};
