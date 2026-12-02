// Route-level middleware for any route with an :id-style param.
// Reads the param, checks it's a positive integer, and stores it as a
// number on req.validatedId so controllers never parse req.params again.
function validateId(paramName = 'id') {
  return function (req, res, next) {
    const id = Number(req.params[paramName]);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: `Invalid ${paramName}` });
    }

    req.validatedId = id;
    next();
  };
}

module.exports = validateId;
