const ordersModel = require('../../models/orders.model');
const httpError = require('../../utils/httpError');
const { ORDER_STATUSES } = require('../../utils/orderStatuses');
const { pageNumber, idParam, oneOf, isClientError } = require('../../utils/pageHelpers');

// GET /admin/orders?status=
async function list(req, res) {
  const status = oneOf(req.query.status, ORDER_STATUSES);
  const result = await ordersModel.findAll(
    { status },
    { page: pageNumber(req.query.page), limit: 12, sortBy: 'order_id', order: 'desc' }
  );
  res.render('admin/orders', {
    title: 'Orders', adminPage: 'orders', result, status, statuses: ORDER_STATUSES, query: { status },
  });
}

// GET /admin/orders/:id
async function detail(req, res) {
  const id = idParam(req.params.id);
  const order = id ? await ordersModel.findById(id) : null;
  if (!order) throw httpError(404, 'We could not find that order.');
  res.render('admin/order', {
    title: `Order #${order.order_id}`, adminPage: 'orders', order, statuses: ORDER_STATUSES,
  });
}

// POST /admin/orders/:id/status  { status }
async function updateStatus(req, res) {
  const id = idParam(req.params.id);
  const status = oneOf(req.body.status, ORDER_STATUSES);
  if (!status) {
    req.flash('danger', 'Please choose a valid status.');
    return res.redirect(`/admin/orders/${id}`);
  }

  try {
    const order = id ? await ordersModel.updateStatus(id, status, req.user.id) : null;
    if (!order) throw httpError(404, 'We could not find that order.');
    req.flash('success', status === 'cancelled'
      ? `Order #${order.order_id} was cancelled and its items went back into stock.`
      : `Order #${order.order_id} is now "${status}".`);
  } catch (err) {
    if (!isClientError(err) || err.status === 404) throw err;
    req.flash('danger', err.message);
  }
  res.redirect(`/admin/orders/${id}`);
}

module.exports = { list, detail, updateStatus };
