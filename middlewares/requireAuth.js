// Guard for the JSON API (/api/...): "you must be logged in to go past this point".
// loadUser already ran, so req.user is either the logged-in user or null.
function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Login required' });
  }
  next();
}

module.exports = requireAuth;
