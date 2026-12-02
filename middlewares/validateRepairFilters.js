// Route-level middleware for GET /repairs and GET /admin/repairs.
// QUERY PARAMS: ?status
const { REPAIR_STATUSES } = require('../utils/repairStatuses');

function validateRepairFilters(req, res, next) {
  const filters = { status: req.query.status };

  if (filters.status !== undefined && !REPAIR_STATUSES.includes(filters.status)) {
    return res.status(400).json({ error: `status must be one of: ${REPAIR_STATUSES.join(', ')}` });
  }

  req.filters = filters;
  next();
}

module.exports = validateRepairFilters;
