const usersModel = require('../models/users.model');
const { ROLES } = require('../utils/roles');

async function getAll(req, res) {
  const result = await usersModel.findAll(req.filters, req.listOptions);
  res.json(result);
}

async function updateRole(req, res) {
  if (!ROLES.includes(req.body.role)) {
    return res.status(400).json({ error: `role must be one of: ${ROLES.join(', ')}` });
  }
  // An admin who removes their own admin role could lock the store out of its dashboard.
  if (req.validatedId === req.user.id && req.body.role !== 'admin') {
    return res.status(400).json({ error: 'You cannot remove your own admin role' });
  }
  const user = await usersModel.updateRole(req.validatedId, req.body.role);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
}

module.exports = { getAll, updateRole };
