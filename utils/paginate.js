// Shared list helper used by every model that returns a list.
//
// Order matters and is always the same:
//   1. sort  -- put the rows in order
//   2. slice -- take just the requested page
// Filtering (by category, status, etc.) happens in the model before this
// is called, so `rows` here is already the filtered set.

function sortRows(rows, sortBy, order) {
  const direction = order === 'desc' ? -1 : 1;

  return rows.slice().sort((a, b) => {
    const left = a[sortBy];
    const right = b[sortBy];

    if (typeof left === 'string' && typeof right === 'string') {
      return left.localeCompare(right) * direction;
    }
    if (left < right) return -1 * direction;
    if (left > right) return 1 * direction;
    return 0;
  });
}

function paginate(rows, { page, limit, sortBy, order }) {
  const sorted = sortRows(rows, sortBy, order);

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;

  return {
    data: sorted.slice(start, start + limit),
    page,
    limit,
    total,
    totalPages,
  };
}

module.exports = { paginate, sortRows };
