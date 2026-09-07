/**
 * src/utils/pagination.js
 *
 * WHY: Pagination logic is needed in every list endpoint. Centralising it
 * means consistent query params (?page=1&limit=10) and a uniform response
 * shape everywhere without copy-pasting.
 */

/**
 * Extract pagination params from request query.
 * Clamps to sensible bounds to prevent abuse (e.g. limit=99999).
 *
 * @param {object} query  req.query
 * @returns {{ page: number, limit: number, skip: number }}
 */
const getPagination = (query) => {
  const page  = Math.max(1, parseInt(query.page)  || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));
  const skip  = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * Build the pagination object that goes into the response envelope.
 *
 * @param {number} total  Total documents matching the query
 * @param {number} page
 * @param {number} limit
 */
const buildPaginationMeta = (total, page, limit) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
  hasNextPage: page < Math.ceil(total / limit),
  hasPrevPage: page > 1,
});

module.exports = { getPagination, buildPaginationMeta };
