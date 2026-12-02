const crypto = require('crypto');
const httpError = require('../utils/httpError');

// CSRF protection for the HTML forms.
//
// The problem: while you are logged in, ANY other website could make your
// browser send a POST to this site, and the browser would attach your
// session cookie. The fix: every form carries a secret token that only pages
// served by this site know. A forged request from another site can't have it.
//
//  - each session gets a random token (created the first time a form is shown)
//  - views/partials include it with <%- csrfField() %> (a hidden input named _csrf)
//  - every POST is rejected unless the submitted _csrf matches the session's token
function csrfProtection(req, res, next) {
  res.locals.csrfField = () => {
    if (!req.session.csrfToken) {
      req.session.csrfToken = crypto.randomBytes(24).toString('hex');
    }
    return `<input type="hidden" name="_csrf" value="${req.session.csrfToken}">`;
  };

  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();

  const expected = req.session.csrfToken;
  const sent = req.body && req.body._csrf;

  const valid =
    typeof expected === 'string' &&
    typeof sent === 'string' &&
    sent.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));

  if (!valid) {
    return next(httpError(403, 'Your form expired or was not valid. Please go back, reload the page and try again.'));
  }
  next();
}

module.exports = csrfProtection;
