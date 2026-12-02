const usersModel = require('../../models/users.model');
const httpError = require('../../utils/httpError');
const { ROLES } = require('../../utils/roles');
const { pageNumber, idParam, oneOf } = require('../../utils/pageHelpers');

// GET /admin/users?role=
async function list(req, res) {
  const role = oneOf(req.query.role, ROLES);
  const result = await usersModel.findAll(
    { role },
    { page: pageNumber(req.query.page), limit: 15, sortBy: 'user_id', order: 'asc' }
  );
  res.render('admin/users', { title: 'Users', adminPage: 'users', result, role, roles: ROLES, query: { role } });
}

// POST /admin/users/:id/role  { role }
async function updateRole(req, res) {
  const id = idParam(req.params.id);
  const role = oneOf(req.body.role, ROLES);
  if (!role) {
    req.flash('danger', 'Please choose a valid role.');
    return res.redirect('/admin/users');
  }

  // An admin who removes their own admin role could lock the store out of its dashboard.
  if (id === req.user.id && role !== 'admin') {
    req.flash('danger', 'You cannot remove your own admin role.');
    return res.redirect('/admin/users');
  }

  const user = id ? await usersModel.updateRole(id, role) : null;
  if (!user) throw httpError(404, 'We could not find that user.');

  req.flash('success', `${user.full_name} is now ${role === 'admin' ? 'an admin' : 'a customer'}.`);
  res.redirect('/admin/users');
}

module.exports = { list, updateRole };
