// One-time messages ("Added to cart", "Wrong password"...) that survive a redirect.
//
//   req.flash('success', 'Saved');  res.redirect('/somewhere');
//
// The message is kept in the session, shown by the next page as `flash`
// (see views/partials/header.ejs) and then deleted.
function flash(req, res, next) {
  req.flash = (type, message) => {
    if (!req.session.flash) req.session.flash = [];
    req.session.flash.push({ type, message });
  };

  res.locals.flash = req.session.flash || [];
  if (req.session.flash) delete req.session.flash;

  next();
}

module.exports = flash;
