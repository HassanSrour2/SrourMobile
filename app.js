const path = require('path');
const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);

const pool = require('./db/pool');
const fmt = require('./utils/format');
const logger = require('./middlewares/logger');
const loadUser = require('./middlewares/loadUser');
const flash = require('./middlewares/flash');
const csrfProtection = require('./middlewares/csrf');
const locals = require('./middlewares/locals');
const errorHandler = require('./middlewares/errorHandler');

// JSON API (/api/...)
const authRoutes = require('./routes/auth.routes');
const categoriesRoutes = require('./routes/categories.routes');
const productsRoutes = require('./routes/products.routes');
const cartRoutes = require('./routes/cart.routes');
const ordersRoutes = require('./routes/orders.routes');
const repairsRoutes = require('./routes/repairs.routes');
const adminRoutes = require('./routes/admin.routes');

// HTML pages rendered with EJS
const webRoutes = require('./routes/web.routes');
const adminWebRoutes = require('./routes/adminWeb.routes');

const app = express();

// In production the site sits behind an HTTPS proxy (Render, Railway, nginx...).
// Without this, Express thinks the request is plain HTTP and express-session
// refuses to send the `secure` login cookie, so nobody could log in.
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// EJS turns the files in views/ into HTML on the server.
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// `fmt` and `siteName` are available in every view.
app.locals.fmt = fmt;
app.locals.siteName = 'Srour Mobile';

// Files in public/ (css, js, images) are served as they are, before anything else.
app.use(express.static(path.join(__dirname, 'public')));

app.use(logger);

// Reads JSON bodies (the API) and <form> bodies (the pages).
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Express 5 leaves req.body undefined when a request has no body;
// controllers read req.body.<field> directly, so default it to {}.
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});

// Sessions. After this middleware every request has req.session.
//
// The browser gets ONE cookie, "connect.sid", holding a random session id
// (signed with SESSION_SECRET so it can't be forged). Everything we put on
// req.session (the user id after login, flash messages, the CSRF token) is
// stored server-side in the `sessions` table, through the same MySQL pool the
// models use. On the next request, express-session reads the cookie, finds the
// row, and rebuilds req.session before any route runs.
app.use(session({
  store: new MySQLStore({
    createDatabaseTable: false,            // db/schema.sql already creates it
    expiration: 24 * 60 * 60 * 1000,       // rows older than a day are removed
    checkExpirationInterval: 15 * 60 * 1000,
  }, pool),
  secret: process.env.SESSION_SECRET,

  // Only save the session once something is put on it (login, flash message,
  // CSRF token). Otherwise every visit would create a row.
  saveUninitialized: false,

  // Don't rewrite the row on every request if nothing changed.
  resave: false,

  cookie: {
    httpOnly: true,                        // JavaScript in the page cannot read it
    sameSite: 'lax',                       // not sent along with cross-site POSTs (CSRF protection)
    secure: process.env.NODE_ENV === 'production', // production: cookie only over HTTPS
    maxAge: 24 * 60 * 60 * 1000,           // 1 day, same as the store's expiration
  },
}));

// req.user = the logged-in user (or null), for the API and the pages.
app.use(loadUser);

// ---- JSON API: same session cookie, answers with JSON ----------------
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/repairs', repairsRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ---- HTML pages ---------------------------------------------------------
app.use(flash);
app.use(csrfProtection);
app.use(locals);

app.use('/admin', adminWebRoutes);
app.use('/', webRoutes);

app.use((req, res) => {
  res.status(404).render('error', { title: 'Page not found', status: 404, message: 'We could not find the page you were looking for.' });
});

// Last: catches errors thrown by any route (Express 5 forwards a rejected
// Promise from an async controller here automatically).
app.use(errorHandler);

module.exports = app;
