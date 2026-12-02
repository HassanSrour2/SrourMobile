const usersModel = require('../models/users.model');
const { hashPassword, verifyPassword, regenerateSession, destroySession } = require('../utils/auth');
const { normalizeEmail, validateRegistration } = require('../utils/validators');

// JSON API login/registration. The HTML pages use controllers/pages/auth.controller.js,
// which follows the same steps but answers with redirects instead of JSON.

// POST /api/auth/register  { fullName, email, password, phone }
// Always creates role = 'customer'. role is never read from req.body --
// that's the only thing stopping anyone from signing up as an admin.
async function register(req, res) {
  const errors = validateRegistration(req.body);
  if (errors.length) {
    return res.status(400).json({ error: errors.join('. ') });
  }

  const email = normalizeEmail(req.body.email);
  if (await usersModel.findByEmail(email)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const user = await usersModel.create({
    fullName: String(req.body.fullName).trim(),
    email,
    passwordHash: await hashPassword(req.body.password),
    phone: String(req.body.phone).trim(),
  });

  // Registering also logs the new customer in.
  await regenerateSession(req);
  req.session.userId = user.user_id;

  res.status(201).json(user);
}

// POST /api/auth/login  { email, password }
async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const user = await usersModel.findByEmail(normalizeEmail(email));
  const valid = user && (await verifyPassword(password, user.password_hash));

  // One message for both "no such email" and "wrong password", so nobody can
  // use this route to test which emails have accounts.
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // Start from a brand-new session id: an id planted before login can't
  // become a logged-in session ("session fixation").
  await regenerateSession(req);

  // THIS is the login. The cookie only holds the session id; the user id
  // lives on the server, in the sessions table.
  req.session.userId = user.user_id;

  delete user.password_hash;
  res.json(user);
}

// GET /api/auth/me  (requireAuth already ran)
async function me(req, res) {
  const user = await usersModel.findById(req.user.id);
  res.json(user);
}

// POST /api/auth/logout
// Deletes the session row. Even if the browser keeps the cookie, the id in it
// no longer matches anything. Works without a session too: destroying an empty
// session is harmless.
async function logout(req, res) {
  await destroySession(req);
  res.clearCookie('connect.sid');
  res.status(204).end();
}

module.exports = { register, login, me, logout };
