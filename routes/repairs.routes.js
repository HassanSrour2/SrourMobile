// Customer-facing: always scoped to the logged-in user. Admin repair
// management lives in routes/admin.routes.js, mounted at /api/admin/repairs.
const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const validateId = require('../middlewares/validateId');
const validateQuery = require('../middlewares/validateQuery');
const validateRepairFilters = require('../middlewares/validateRepairFilters');
const repairsController = require('../controllers/repairs.controller');

const router = express.Router();
const REPAIR_SORT_FIELDS = ['repair_id', 'created_at', 'status'];

router.use(requireAuth);

router.use((req, res, next) => {
  req.filters = { userId: req.user.id };
  next();
});

router.get('/', validateQuery(REPAIR_SORT_FIELDS), validateRepairFilters, repairsController.getAll);
router.get('/:id', validateId(), repairsController.getOne);
router.post('/', repairsController.create);

module.exports = router;
