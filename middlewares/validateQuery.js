// Route-level middleware for list endpoints (GET /products, GET /orders...).
// Converts and checks the three things every list endpoint shares --
// page, limit and sort -- and stores the result on req.listOptions.
// A factory because the sortable fields differ per resource.
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const DIRECTIONS = ['asc', 'desc'];

function validateQuery(sortableFields) {
  return function (req, res, next) {
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? DEFAULT_LIMIT : Number(req.query.limit);
    const sortBy = req.query.sortBy || sortableFields[0];
    const order = req.query.order || 'asc';

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ error: 'page must be a positive integer' });
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      return res.status(400).json({ error: `limit must be an integer between 1 and ${MAX_LIMIT}` });
    }
    if (!sortableFields.includes(sortBy)) {
      return res.status(400).json({ error: `sortBy must be one of: ${sortableFields.join(', ')}` });
    }
    if (!DIRECTIONS.includes(order)) {
      return res.status(400).json({ error: `order must be one of: ${DIRECTIONS.join(', ')}` });
    }

    req.listOptions = { page, limit, sortBy, order };
    next();
  };
}

module.exports = validateQuery;
