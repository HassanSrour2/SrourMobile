// The website itself (HTML pages). Mounted at / in app.js.
//
//   public      home, shop, product, about, contact, faq, login, register
//   customer    cart, checkout, orders, repair requests (requireCustomer)
//
// The admin pages live in routes/adminWeb.routes.js (mounted at /admin).
const express = require('express');
const { requireCustomer } = require('../middlewares/pageGuards');
const shopController = require('../controllers/pages/shop.controller');
const authController = require('../controllers/pages/auth.controller');
const cartController = require('../controllers/pages/cart.controller');
const ordersController = require('../controllers/pages/orders.controller');
const repairsController = require('../controllers/pages/repairs.controller');

const router = express.Router();

// ---- Public ---------------------------------------------------------------
router.get('/', shopController.home);
router.get('/shop', shopController.shop);
router.get('/products/:id', shopController.product);
router.get('/about', shopController.about);
router.get('/contact', shopController.contact);
router.get('/faq', shopController.faq);

router.get('/login', authController.loginForm);
router.post('/login', authController.login);
router.get('/register', authController.registerForm);
router.post('/register', authController.register);
router.post('/logout', authController.logout);

// ---- Cart and checkout (customers) -------------------------------------
router.get('/cart', requireCustomer, cartController.view);
router.post('/cart/add', requireCustomer, cartController.add);
router.post('/cart/items/:id/update', requireCustomer, cartController.update);
router.post('/cart/items/:id/remove', requireCustomer, cartController.remove);
router.post('/cart/clear', requireCustomer, cartController.clear);
router.get('/checkout', requireCustomer, cartController.checkoutForm);
router.post('/checkout', requireCustomer, cartController.checkout);

// ---- Orders (customers) -------------------------------------------------
router.get('/orders', requireCustomer, ordersController.list);
router.get('/orders/:id', requireCustomer, ordersController.detail);

// ---- Repairs (customers) -------------------------------------------------
router.get('/repairs', requireCustomer, repairsController.list);
router.get('/repairs/new', requireCustomer, repairsController.newForm);
router.post('/repairs', requireCustomer, repairsController.create);
router.get('/repairs/:id', requireCustomer, repairsController.detail);

module.exports = router;
