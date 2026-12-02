// Everything in this file requires role = 'admin'. Mounted at /api/admin
// in app.js. Grouped by resource with comments, the same resources as
// routes/categories.routes.js, products.routes.js etc. -- just the
// mutating / privileged actions those public routers don't expose.
const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const requireAdmin = require('../middlewares/requireAdmin');
const validateId = require('../middlewares/validateId');
const validateQuery = require('../middlewares/validateQuery');
const validateOrderFilters = require('../middlewares/validateOrderFilters');
const validateRepairFilters = require('../middlewares/validateRepairFilters');

const categoriesController = require('../controllers/categories.controller');
const productsController = require('../controllers/products.controller');
const inventoryController = require('../controllers/inventory.controller');
const ordersController = require('../controllers/orders.controller');
const repairsController = require('../controllers/repairs.controller');
const usersController = require('../controllers/users.controller');

const { ROLES } = require('../utils/roles');

const router = express.Router();
const ORDER_SORT_FIELDS = ['order_id', 'order_date', 'status', 'total_amount'];
const REPAIR_SORT_FIELDS = ['repair_id', 'created_at', 'status'];
const USER_SORT_FIELDS = ['user_id', 'full_name', 'created_at'];

router.use(requireAuth, requireAdmin);

// ---- Categories ----------------------------------------------------
router.post('/categories', categoriesController.create);
router.patch('/categories/:id', validateId(), categoriesController.rename);
router.delete('/categories/:id', validateId(), categoriesController.remove);

// ---- Products --------------------------------------------------------
router.post('/products', productsController.create);
router.patch('/products/:id', validateId(), productsController.update);
router.delete('/products/:id', validateId(), productsController.remove);

// ---- Inventory ---------------------------------------------------------
router.get('/inventory', inventoryController.getAll);
router.get('/inventory/:id/movements', validateId(), inventoryController.getMovements);
router.post('/inventory/:id/restock', validateId(), inventoryController.restock);
router.post('/inventory/:id/adjust', validateId(), inventoryController.adjust);

// ---- Orders ------------------------------------------------------------
router.get('/orders', validateQuery(ORDER_SORT_FIELDS), validateOrderFilters, (req, res, next) => {
  req.filters.userId = undefined; // admins see every order, not just their own
  next();
}, ordersController.getAll);
router.get('/orders/:id', validateId(), ordersController.getOne);
router.patch('/orders/:id', validateId(), ordersController.updateStatus);

// ---- Repairs -----------------------------------------------------------
router.get('/repairs', validateQuery(REPAIR_SORT_FIELDS), validateRepairFilters, (req, res, next) => {
  req.filters.userId = undefined;
  next();
}, repairsController.getAll);
router.get('/repairs/:id', validateId(), repairsController.getOne);
router.patch('/repairs/:id', validateId(), repairsController.updateRequest);
router.post('/repairs/:id/updates', validateId(), repairsController.addUpdate);

// ---- Users ---------------------------------------------------------------
router.get('/users', validateQuery(USER_SORT_FIELDS), (req, res, next) => {
  req.filters = { role: ROLES.includes(req.query.role) ? req.query.role : undefined };
  next();
}, usersController.getAll);
router.patch('/users/:id', validateId(), usersController.updateRole);

module.exports = router;
