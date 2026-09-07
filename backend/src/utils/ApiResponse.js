/**
 * src/utils/ApiResponse.js
 *
 * WHY: All API responses should share the same envelope shape so the frontend
 * can depend on a predictable contract: { success, data, pagination?, message? }
 * One helper function keeps every controller concise and consistent.
 */

/**
 * Send a successful JSON response.
 *
 * @param {object}  res         Express response object
 * @param {number}  statusCode  HTTP status (default 200)
 * @param {*}       data        Payload (object, array, null)
 * @param {string}  message     Optional human-readable note
 * @param {object}  pagination  Optional { page, limit, total, totalPages }
 */
const sendSuccess = (res, statusCode = 200, data = null, message = 'Success', pagination = null) => {
  const body = { success: true, message, data };
  if (pagination) body.pagination = pagination;
  return res.status(statusCode).json(body);
};

module.exports = { sendSuccess };
