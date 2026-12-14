/**
 * Wraps an async Express handler so rejected promises are forwarded to the
 * centralized error handler. (Express 5 already does this for most cases, but
 * keeping the wrapper makes the intent explicit and works in every setup.)
 */
export const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};
