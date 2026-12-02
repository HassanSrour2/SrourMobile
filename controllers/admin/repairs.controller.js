const repairsModel = require('../../models/repairs.model');
const httpError = require('../../utils/httpError');
const { REPAIR_STATUSES } = require('../../utils/repairStatuses');
const { pageNumber, idParam, oneOf } = require('../../utils/pageHelpers');

// GET /admin/repairs?status=
async function list(req, res) {
  const status = oneOf(req.query.status, REPAIR_STATUSES);
  const result = await repairsModel.findAll(
    { status },
    { page: pageNumber(req.query.page), limit: 12, sortBy: 'repair_id', order: 'desc' }
  );
  res.render('admin/repairs', {
    title: 'Repair requests', adminPage: 'repairs', result, status, statuses: REPAIR_STATUSES, query: { status },
  });
}

// GET /admin/repairs/:id
async function detail(req, res) {
  const id = idParam(req.params.id);
  const repair = id ? await repairsModel.findById(id) : null;
  if (!repair) throw httpError(404, 'We could not find that repair request.');
  res.render('admin/repair', {
    title: `Repair #${repair.repair_id}`, adminPage: 'repairs', repair, statuses: REPAIR_STATUSES,
  });
}

// POST /admin/repairs/:id/updates  { status, note }
// Adds a line to the history the customer sees and sets the current status.
async function addUpdate(req, res) {
  const id = idParam(req.params.id);
  const status = oneOf(req.body.status, REPAIR_STATUSES);
  if (!status) {
    req.flash('danger', 'Please choose a valid status.');
    return res.redirect(`/admin/repairs/${id}`);
  }

  const note = (req.body.note || '').trim();
  const repair = id ? await repairsModel.addUpdate(id, req.user.id, { status, note }) : null;
  if (!repair) throw httpError(404, 'We could not find that repair request.');

  req.flash('success', 'Update posted. The customer can see it now.');
  res.redirect(`/admin/repairs/${id}`);
}

// POST /admin/repairs/:id/cost  { estimatedCost }  (empty = clear it)
async function setCost(req, res) {
  const id = idParam(req.params.id);
  const raw = (req.body.estimatedCost || '').trim();
  const cost = raw === '' ? '' : Number(raw);

  if (cost !== '' && (!Number.isFinite(cost) || cost < 0)) {
    req.flash('danger', 'The estimated cost must be a number, 0 or more.');
    return res.redirect(`/admin/repairs/${id}`);
  }

  const repair = id ? await repairsModel.updateRequest(id, { estimatedCost: cost }) : null;
  if (!repair) throw httpError(404, 'We could not find that repair request.');

  req.flash('success', 'Estimated cost saved.');
  res.redirect(`/admin/repairs/${id}`);
}

module.exports = { list, detail, addUpdate, setCost };
