// Error-handling middleware: Express recognises it by its FOUR arguments.
// It must be registered last, in app.js, after every route.
//
// mysql2 errors carry MySQL's error name in `code`. The ones below mean
// "the client sent bad data", so they get a 4xx instead of a 500.
// (MariaDB reports a failed CHECK as ER_CONSTRAINT_FAILED, MySQL as ER_CHECK_CONSTRAINT_VIOLATED.)
const CLIENT_ERRORS = {
  ER_BAD_NULL_ERROR: 'A required field is missing',
  ER_NO_REFERENCED_ROW_2: 'A referenced record does not exist',
  ER_CHECK_CONSTRAINT_VIOLATED: 'A value is outside the allowed range',
  ER_CONSTRAINT_FAILED: 'A value is outside the allowed range',
  ER_TRUNCATED_WRONG_VALUE_FOR_FIELD: 'A value has the wrong type',
  ER_WARN_DATA_OUT_OF_RANGE: 'A number is out of range',
  ER_DATA_TOO_LONG: 'A value is too long',
  ER_DUP_ENTRY: 'A record with this value already exists',
};

// Works out { status, message } for any error.
function describe(err) {
  // express.json() / express.urlencoded() throw this when the body can't be parsed.
  if (err.type === 'entity.parse.failed') {
    return { status: 400, message: 'Request body is not valid JSON' };
  }

  // A row this one depends on still exists (e.g. deleting a category that
  // still has products). That's a conflict, not bad data.
  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return { status: 409, message: 'Cannot delete: this record is still in use elsewhere' };
  }

  if (CLIENT_ERRORS[err.code]) {
    return { status: 400, message: CLIENT_ERRORS[err.code] };
  }

  // Errors our own code throws on purpose (e.g. "not enough stock") carry a
  // .status; anything else is unexpected and becomes a 500.
  if (err.status) {
    return { status: err.status, message: err.message };
  }

  console.error(err);
  return { status: 500, message: 'Something went wrong on our side. Please try again.' };
}

function errorHandler(err, req, res, next) {
  const { status, message } = describe(err);

  // The JSON API answers with JSON, the pages with an error page.
  if (req.originalUrl.startsWith('/api')) {
    return res.status(status).json({ error: status === 500 ? 'Internal server error' : message });
  }

  res.status(status).render('error', { title: 'Error', status, message });
}

module.exports = errorHandler;
