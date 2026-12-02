// Public: browsing the catalog. Admin create/update/delete live in
// routes/admin.routes.js, mounted at /api/admin/products.
const express = require('express');
const validateId = require('../middlewares/validateId');
const validateQuery = require('../middlewares/validateQuery');
const validateProductFilters = require('../middlewares/validateProductFilters');
const productsController = require('../controllers/products.controller');

const router = express.Router();

const PRODUCT_SORT_FIELDS = ['product_id', 'name', 'price', 'brand'];

router.get('/', validateQuery(PRODUCT_SORT_FIELDS), validateProductFilters, productsController.getAll);
router.get('/:id', validateId(), productsController.getOne);

module.exports = router;
