// The admin pages. Mounted at /admin in app.js.
//
// Every route here is behind requireAdminPage: not logged in -> login page,
// logged in as a customer -> 403 page. The role check is on the server, so
// typing the URL by hand gets a customer nowhere.
const express = require('express');
const { requireAdminPage } = require('../middlewares/pageGuards');
const dashboardController = require('../controllers/admin/dashboard.controller');
const productsController = require('../controllers/admin/products.controller');
const categoriesController = require('../controllers/admin/categories.controller');
const inventoryController = require('../controllers/admin/inventory.controller');
const ordersController = require('../controllers/admin/orders.controller');
const repairsController = require('../controllers/admin/repairs.controller');
const usersController = require('../controllers/admin/users.controller');

const router = express.Router();

router.use(requireAdminPage);

router.get('/', dashboardController.show);

// ---- Products ---------------------------------------------------------------
router.get('/products', productsController.list);
router.get('/products/new', productsController.newForm);
router.post('/products', productsController.create);
router.get('/products/:id/edit', productsController.editForm);
router.post('/products/:id', productsController.update);
router.post('/products/:id/delete', productsController.remove);

// ---- Categories -----------------------------------------------------------------
router.get('/categories', categoriesController.list);
router.post('/categories', categoriesController.create);
router.post('/categories/:id', categoriesController.rename);
router.post('/categories/:id/delete', categoriesController.remove);

// ---- Inventory ---------------------------------------------------------------------
router.get('/inventory', inventoryController.list);
router.get('/inventory/:id', inventoryController.detail);
router.post('/inventory/:id/restock', inventoryController.restock);
router.post('/inventory/:id/adjust', inventoryController.adjust);

// ---- Orders ------------------------------------------------------------------------
router.get('/orders', ordersController.list);
router.get('/orders/:id', ordersController.detail);
router.post('/orders/:id/status', ordersController.updateStatus);

// ---- Repairs -------------------------------------------------------------------------
router.get('/repairs', repairsController.list);
router.get('/repairs/:id', repairsController.detail);
router.post('/repairs/:id/updates', repairsController.addUpdate);
router.post('/repairs/:id/cost', repairsController.setCost);

// ---- Users ----------------------------------------------------------------------------
router.get('/users', usersController.list);
router.post('/users/:id/role', usersController.updateRole);

module.exports = router;
