const usersModel = require('../models/users.model');

// Runs on EVERY request, right after express-session.
//
// Login stored the user's id in req.session.userId (the browser only holds a
// signed cookie with the session id). This turns that id back into a user and
// puts it on req.user, so every later middleware and controller can simply
// read req.user. The pages also get it as `currentUser` for the navbar.
//
// req.user is null for visitors who are not logged in; the route guards
// (requireAuth / requireLogin ...) decide what to do about that.
async function loadUser(req, res, next) {
  req.user = null;
  res.locals.currentUser = null;

  if (req.session.userId) {
    const user = await usersModel.findById(req.session.userId);

    if (user) {
      req.user = {
        id: user.user_id,
        role: user.role,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
      };
      res.locals.currentUser = req.user;
    } else {
      // The session is valid but the account is gone (deleted since login): forget it.
      delete req.session.userId;
    }
  }

  next();
}

module.exports = loadUser;
