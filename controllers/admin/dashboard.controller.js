const dashboardModel = require('../../models/dashboard.model');

// GET /admin
async function show(req, res) {
  const summary = await dashboardModel.getAdminSummary();
  res.render('admin/dashboard', { title: 'Admin dashboard', adminPage: 'dashboard', summary });
}

module.exports = { show };
