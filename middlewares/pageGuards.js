const httpError = require('../utils/httpError');

// The same checks as requireAuth / requireAdmin, but for the HTML pages:
// instead of a JSON 401/403 the visitor is sent to the login page (with a
// message), or sees an error page.

// Only remember where the visitor wanted to go when it is a page they can GET again.
function rememberDestination(req) {
  if (req.method === 'GET') req.session.returnTo = req.originalUrl;
}

// Any logged-in user.
function requireLogin(req, res, next) {
  if (!req.user) {
    req.flash('warning', 'Please log in to continue.');
    rememberDestination(req);
    return res.redirect('/login');
  }
  next();
}

// Cart, checkout, orders and repair requests belong to customers.
// Admins manage the store from the dashboard instead.
function requireCustomer(req, res, next) {
  requireLogin(req, res, () => {
    if (req.user.role === 'admin') {
      req.flash('info', 'Admin accounts manage the store from the dashboard.');
      return res.redirect('/admin');
    }
    next();
  });
}

// Everything under /admin.
function requireAdminPage(req, res, next) {
  requireLogin(req, res, () => {
    if (req.user.role !== 'admin') {
      return next(httpError(403, 'You do not have permission to open this page.'));
    }
    next();
  });
}

module.exports = { requireLogin, requireCustomer, requireAdminPage };
