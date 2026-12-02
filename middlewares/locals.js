const categoriesModel = require('../models/categories.model');
const cartModel = require('../models/cart.model');

// Values every page needs: the categories in the navbar, the cart badge
// and the current path (to highlight the active link).
async function locals(req, res, next) {
  res.locals.currentPath = req.path;
  res.locals.currentUrl = req.originalUrl;
  res.locals.activeCategory = typeof req.query.category === 'string' ? req.query.category : '';
  res.locals.navCategories = await categoriesModel.findAll();
  res.locals.cartCount =
    req.user && req.user.role === 'customer' ? await cartModel.countItems(req.user.id) : 0;
  next();
}

module.exports = locals;
