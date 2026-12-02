// Public: browsing the catalog. Admin create/rename/delete live in
// routes/admin.routes.js, mounted at /api/admin/categories.
const express = require('express');
const categoriesController = require('../controllers/categories.controller');

const router = express.Router();

router.get('/', categoriesController.getAll);

module.exports = router;
