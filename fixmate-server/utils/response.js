/**
 * Consistent success response helpers.
 *
 * Single resource:
 *   { success: true, message?, data: {...} }
 *
 * List:
 *   { success: true, data: [...], pagination: { page, limit, total, totalPages } }
 */

export function sendSuccess(res, data, { status = 200, message } = {}) {
  const body = { success: true };
  if (message) body.message = message;
  body.data = data;
  return res.status(status).json(body);
}

export function buildPagination(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

export function sendList(res, items, pagination, { message } = {}) {
  const body = { success: true };
  if (message) body.message = message;
  body.data = items;
  body.pagination = pagination;
  return res.status(200).json(body);
}
