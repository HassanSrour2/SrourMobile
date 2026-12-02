const repairsModel = require('../../models/repairs.model');
const httpError = require('../../utils/httpError');
const { REPAIR_STATUSES } = require('../../utils/repairStatuses');
const { pageNumber, idParam, oneOf } = require('../../utils/pageHelpers');

const DEVICE_TYPES = ['phone', 'tablet', 'smartwatch', 'headphones', 'other'];

// GET /repairs -- the logged-in customer's repair requests
async function list(req, res) {
  const status = oneOf(req.query.status, REPAIR_STATUSES);
  const result = await repairsModel.findAll(
    { userId: req.user.id, status },
    { page: pageNumber(req.query.page), limit: 8, sortBy: 'repair_id', order: 'desc' }
  );
  res.render('repairs', { title: 'My repairs', result, status, statuses: REPAIR_STATUSES, query: { status } });
}

// GET /repairs/new
function newForm(req, res) {
  res.render('repair-new', { title: 'Request a repair', errors: [], values: { deviceType: 'phone' }, deviceTypes: DEVICE_TYPES });
}

// POST /repairs
async function create(req, res) {
  const values = {
    deviceType: req.body.deviceType,
    brand: (req.body.brand || '').trim(),
    model: (req.body.model || '').trim(),
    issueDescription: (req.body.issueDescription || '').trim(),
  };

  const errors = [];
  if (!DEVICE_TYPES.includes(values.deviceType)) errors.push('Please choose the type of device');
  if (!values.brand) errors.push('Brand is required');
  else if (values.brand.length > 50) errors.push('Brand is too long (50 characters at most)');
  if (!values.model) errors.push('Model is required');
  else if (values.model.length > 100) errors.push('Model is too long (100 characters at most)');
  if (values.issueDescription.length < 10) errors.push('Please describe the problem (at least 10 characters)');

  if (errors.length) {
    return res.status(400).render('repair-new', { title: 'Request a repair', errors, values, deviceTypes: DEVICE_TYPES });
  }

  const repair = await repairsModel.create(req.user.id, values);
  req.flash('success', `Your repair request #${repair.repair_id} was received. We will keep you updated here.`);
  res.redirect(`/repairs/${repair.repair_id}`);
}

// GET /repairs/:id -- request details and its status history
async function detail(req, res) {
  const id = idParam(req.params.id);
  const repair = id ? await repairsModel.findById(id, { userId: req.user.id }) : null;
  if (!repair) throw httpError(404, 'We could not find that repair request.');
  res.render('repair', { title: `Repair #${repair.repair_id}`, repair });
}

module.exports = { DEVICE_TYPES, list, newForm, create, detail };
