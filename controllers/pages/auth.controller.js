const usersModel = require('../../models/users.model');
const { hashPassword, verifyPassword, regenerateSession } = require('../../utils/auth');
const { normalizeEmail, validateRegistration } = require('../../utils/validators');
const { safeRedirect } = require('../../utils/pageHelpers');

// Where to go after logging in: the page the visitor wanted, or their home page.
function afterLogin(req, user) {
  const wanted = req.session.returnTo;
  delete req.session.returnTo;

  // A customer who was sent to the login page from /admin must not be sent
  // straight back to a "no permission" page: take them to the shop instead.
  const wantedAdminPage = typeof wanted === 'string' && /^\/admin(\/|\?|$)/i.test(wanted);
  if (wantedAdminPage && user.role !== 'admin') return '/';

  return safeRedirect(wanted, user.role === 'admin' ? '/admin' : '/');
}

// Starts a fresh session id (session fixation protection) and stores the user in it.
// regenerate() throws the old session away, including the page the visitor wanted
// and any flash messages, so the page is carried over by hand.
async function startSession(req, userId) {
  const wanted = req.session.returnTo;
  await regenerateSession(req);
  req.session.userId = userId;
  if (wanted) req.session.returnTo = wanted;
}

// GET /login
function loginForm(req, res) {
  if (req.user) return res.redirect('/');
  res.render('login', { title: 'Log in', error: null, values: {} });
}

// POST /login
async function login(req, res) {
  const email = normalizeEmail(req.body.email);
  const password = req.body.password;

  const user = email && typeof password === 'string' ? await usersModel.findByEmail(email) : null;
  const valid = user && (await verifyPassword(password, user.password_hash));

  // One message for "no such email" and "wrong password", so the form can't be
  // used to find out which emails have accounts.
  if (!valid) {
    return res.status(401).render('login', {
      title: 'Log in',
      error: 'Invalid email or password.',
      values: { email: req.body.email },
    });
  }

  await startSession(req, user.user_id);
  req.flash('success', `Welcome back, ${user.full_name}!`);
  res.redirect(afterLogin(req, user));
}

// GET /register
function registerForm(req, res) {
  if (req.user) return res.redirect('/');
  res.render('register', { title: 'Create an account', errors: [], values: {} });
}

// POST /register -- always creates a customer; role is never read from the form.
async function register(req, res) {
  const values = { fullName: req.body.fullName, email: req.body.email, phone: req.body.phone };
  const errors = validateRegistration(req.body);

  if (!errors.length && req.body.password !== req.body.confirmPassword) {
    errors.push('The two passwords do not match');
  }

  const email = normalizeEmail(req.body.email);
  if (!errors.length && (await usersModel.findByEmail(email))) {
    errors.push('An account with this email already exists');
  }

  if (errors.length) {
    return res.status(400).render('register', { title: 'Create an account', errors, values });
  }

  const user = await usersModel.create({
    fullName: String(req.body.fullName).trim(),
    email,
    passwordHash: await hashPassword(req.body.password),
    phone: String(req.body.phone).trim(),
  });

  await startSession(req, user.user_id);
  req.flash('success', 'Your account is ready. Welcome to Srour Mobile!');
  res.redirect(afterLogin(req, user));
}

// POST /logout
async function logout(req, res) {
  // A new, empty session replaces the old one (its row is deleted), and carries the goodbye message.
  await regenerateSession(req);
  req.flash('info', 'You have been logged out.');
  res.redirect('/');
}

module.exports = { loginForm, login, registerForm, register, logout };
