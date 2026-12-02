// Errors our own code throws on purpose (e.g. "not enough stock") carry a
// .status. The error handler turns them into that HTTP status instead of a 500.
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = httpError;
