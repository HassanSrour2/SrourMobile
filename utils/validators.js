// Small input checks shared by the page controllers and the JSON API controllers.
const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Email is the login name, so "Alice@Example.com" and "alice@example.com" must be the same account.
function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isEmail(email) {
  return EMAIL_PATTERN.test(email) && email.length <= 150;
}

// Returns a list of problems with a registration form / body (empty list = fine).
function validateRegistration({ fullName, email, password, phone }) {
  const errors = [];
  if (!fullName || !String(fullName).trim()) errors.push('Full name is required');
  else if (String(fullName).trim().length > 100) errors.push('Full name is too long');

  if (!email || !isEmail(normalizeEmail(email))) errors.push('A valid email address is required');

  if (!phone || !String(phone).trim()) errors.push('Phone number is required');
  else if (String(phone).trim().length > 20) errors.push('Phone number is too long (20 characters at most)');

  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    errors.push(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  return errors;
}

module.exports = { MIN_PASSWORD_LENGTH, normalizeEmail, isEmail, validateRegistration };
