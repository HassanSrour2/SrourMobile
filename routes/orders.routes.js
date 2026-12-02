// Customer-facing: always scoped to the logged-in user (req.user.id),
// never to an id in the URL. Admin order management lives in
// routes/admin.routes.js, mounted at /api/admin/orders.
const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const validateId = require('../middlewares/validateId');
const validateQuery = require('../middlewares/validateQuery');
const validateOrderFilters = require('../middlewares/validateOrderFilters');
const ordersController = require('../controllers/orders.controller');

const router = express.Router();
const ORDER_SORT_FIELDS = ['order_id', 'order_date', 'status', 'total_amount'];

router.use(requireAuth);

// Narrows every request on this router to "my orders": the same
// req.filters object the controller reads for status also carries userId.
router.use((req, res, next) => {
  req.filters = { userId: req.user.id };
  next();
});

router.get('/', validateQuery(ORDER_SORT_FIELDS), validateOrderFilters, ordersController.getAll);
router.get('/:id', validateId(), ordersController.getOne);
router.post('/', ordersController.create);
router.post('/:id/payments', validateId(), ordersController.addPayment);

module.exports = router;
