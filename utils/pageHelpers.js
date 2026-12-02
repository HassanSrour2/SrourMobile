// Small helpers shared by the page controllers.

// Only follow redirect targets that stay on this site ("/cart", not "https://evil.com"
// or "//evil.com"), so a crafted link can't bounce a logged-in user to another website.
function safeRedirect(target, fallback = '/') {
  if (typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') && !target.includes('\\')) {
    return target;
  }
  return fallback;
}

// Mistakes the visitor can fix (not enough stock, a cancelled order...) are shown as a
// message. Anything else is a real bug and goes to the error page.
function isClientError(err) {
  return Boolean(err.status) && err.status < 500;
}

// "?page=3" -> 3, anything invalid -> 1
function pageNumber(value) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

// A positive whole number from the URL (:id), or null when it isn't one.
function idParam(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// A trimmed non-empty string, or undefined.
function text(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

// The value if it is one of the allowed ones, otherwise undefined.
function oneOf(value, allowed) {
  return allowed.includes(value) ? value : undefined;
}

// A finite number >= 0 from a form field, or undefined.
function amount(value) {
  if (value === undefined || value === '') return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

module.exports = { safeRedirect, isClientError, pageNumber, idParam, text, oneOf, amount };
