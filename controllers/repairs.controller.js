const repairsModel = require('../models/repairs.model');
const { REPAIR_STATUSES } = require('../utils/repairStatuses');

const DEVICE_TYPES = ['phone', 'tablet', 'smartwatch', 'headphones', 'other'];

async function getAll(req, res) {
  const result = await repairsModel.findAll(req.filters, req.listOptions);
  res.json(result);
}

async function getOne(req, res) {
  const repair = await repairsModel.findById(req.validatedId, { userId: req.filters?.userId });
  if (!repair) return res.status(404).json({ error: 'Repair request not found' });
  res.json(repair);
}

async function create(req, res) {
  const { deviceType, brand, model, issueDescription } = req.body;
  if (!deviceType || !brand || !model || !issueDescription) {
    return res.status(400).json({ error: 'deviceType, brand, model and issueDescription are required' });
  }
  if (!DEVICE_TYPES.includes(deviceType)) {
    return res.status(400).json({ error: `deviceType must be one of: ${DEVICE_TYPES.join(', ')}` });
  }

  const repair = await repairsModel.create(req.user.id, { deviceType, brand, model, issueDescription });
  res.status(201).json(repair);
}

// Admin only: set status and/or estimated_cost directly.
async function updateRequest(req, res) {
  const { status, estimatedCost } = req.body;
  if (status !== undefined && !REPAIR_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${REPAIR_STATUSES.join(', ')}` });
  }

  const repair = await repairsModel.updateRequest(req.validatedId, { status, estimatedCost });
  if (!repair) return res.status(404).json({ error: 'Repair request not found' });
  res.json(repair);
}

// Admin only: post a status update the customer will see in their history.
async function addUpdate(req, res) {
  const { status, note } = req.body;
  if (!REPAIR_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${REPAIR_STATUSES.join(', ')}` });
  }

  const repair = await repairsModel.addUpdate(req.validatedId, req.user.id, { status, note });
  if (!repair) return res.status(404).json({ error: 'Repair request not found' });
  res.status(201).json(repair);
}

module.exports = { getAll, getOne, create, updateRequest, addUpdate };
