// Route-level middleware for GET /orders and GET /admin/orders.
// QUERY PARAMS: ?status
const { ORDER_STATUSES } = require('../utils/orderStatuses');

function validateOrderFilters(req, res, next) {
  const filters = { status: req.query.status };

  if (filters.status !== undefined && !ORDER_STATUSES.includes(filters.status)) {
    return res.status(400).json({ error: `status must be one of: ${ORDER_STATUSES.join(', ')}` });
  }

  req.filters = filters;
  next();
}

module.exports = validateOrderFilters;
