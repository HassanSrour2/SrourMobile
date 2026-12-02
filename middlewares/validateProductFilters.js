// Route-level middleware for GET /products.
// QUERY PARAMS: ?category (category name), ?brand, ?minPrice, ?maxPrice, ?search
function toNumber(value) {
  return value === undefined ? undefined : Number(value);
}

function validateProductFilters(req, res, next) {
  const filters = {
    category: req.query.category,
    brand: req.query.brand,
    minPrice: toNumber(req.query.minPrice),
    maxPrice: toNumber(req.query.maxPrice),
    search: req.query.search,
  };

  for (const field of ['minPrice', 'maxPrice']) {
    if (Number.isNaN(filters[field])) {
      return res.status(400).json({ error: `${field} must be a number` });
    }
  }
  for (const field of ['category', 'brand', 'search']) {
    if (filters[field] !== undefined && typeof filters[field] !== 'string') {
      return res.status(400).json({ error: `${field} must be a single value` });
    }
  }

  req.filters = filters;
  next();
}

module.exports = validateProductFilters;
