const ordersModel = require('../../models/orders.model');
const httpError = require('../../utils/httpError');
const { ORDER_STATUSES } = require('../../utils/orderStatuses');
const { pageNumber, idParam, oneOf } = require('../../utils/pageHelpers');

// GET /orders -- the logged-in customer's orders, newest first
async function list(req, res) {
  const status = oneOf(req.query.status, ORDER_STATUSES);
  const result = await ordersModel.findAll(
    { userId: req.user.id, status },
    { page: pageNumber(req.query.page), limit: 8, sortBy: 'order_id', order: 'desc' }
  );
  res.render('orders', { title: 'My orders', result, status, statuses: ORDER_STATUSES, query: { status } });
}

// GET /orders/:id -- someone else's order is a 404, never a peek
async function detail(req, res) {
  const id = idParam(req.params.id);
  const order = id ? await ordersModel.findById(id, { userId: req.user.id }) : null;
  if (!order) throw httpError(404, 'We could not find that order.');
  res.render('order', { title: `Order #${order.order_id}`, order });
}

module.exports = { list, detail };
