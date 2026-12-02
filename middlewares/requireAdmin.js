// Guard for the JSON API. Must run AFTER requireAuth, so req.user already exists.
// requireAuth answers "WHO are you?"; this answers "are you ALLOWED to do this?".
// This is the real security check -- hiding admin buttons from customers in
// the pages is not enough on its own.
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    // 403 Forbidden, not 401: we know who you are, you just can't do this.
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = requireAdmin;
