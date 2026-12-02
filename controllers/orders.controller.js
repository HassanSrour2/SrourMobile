const ordersModel = require('../models/orders.model');
const paymentsModel = require('../models/payments.model');
const { ORDER_STATUSES } = require('../utils/orderStatuses');

// Customer: my orders only (req.filters.userId is set below by each route).
async function getAll(req, res) {
  const result = await ordersModel.findAll(req.filters, req.listOptions);
  res.json(result);
}

async function getOne(req, res) {
  // req.filters.userId narrows this to "my order" on the customer route;
  // it's undefined on the admin route, so admins can open any order.
  const order = await ordersModel.findById(req.validatedId, { userId: req.filters?.userId });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
}

async function create(req, res) {
  if (!req.body.shippingAddress) {
    return res.status(400).json({ error: 'shippingAddress is required' });
  }
  const order = await ordersModel.createFromCart(req.user.id, { shippingAddress: req.body.shippingAddress });
  res.status(201).json(order);
}

// Admin only.
async function updateStatus(req, res) {
  if (!ORDER_STATUSES.includes(req.body.status)) {
    return res.status(400).json({ error: `status must be one of: ${ORDER_STATUSES.join(', ')}` });
  }
  const order = await ordersModel.updateStatus(req.validatedId, req.body.status, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
}

async function addPayment(req, res) {
  const { amount, method } = req.body;
  if (!amount || !method) {
    return res.status(400).json({ error: 'amount and method are required' });
  }

  const order = await ordersModel.findById(req.validatedId, { userId: req.user.id });
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const payment = await paymentsModel.create(order.order_id, { amount, method });
  res.status(201).json(payment);
}

module.exports = { getAll, getOne, create, updateStatus, addPayment };
