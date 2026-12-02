const cartModel = require('../../models/cart.model');
const ordersModel = require('../../models/orders.model');
const paymentsModel = require('../../models/payments.model');
const { safeRedirect, isClientError, idParam } = require('../../utils/pageHelpers');

// GET /cart
async function view(req, res) {
  const cart = await cartModel.getCart(req.user.id);
  res.render('cart', { title: 'Your cart', cart });
}

// POST /cart/add  { productId, quantity, buyNow?, returnTo? }
async function add(req, res) {
  const back = safeRedirect(req.body.returnTo, '/shop');
  try {
    await cartModel.addItem(req.user.id, Number(req.body.productId), req.body.quantity || 1);
  } catch (err) {
    if (!isClientError(err)) throw err;
    req.flash('danger', err.message);
    return res.redirect(back);
  }

  if (req.body.buyNow) return res.redirect('/checkout');

  req.flash('success', 'Added to your cart.');
  res.redirect(back);
}

// POST /cart/items/:id/update  { quantity }
async function update(req, res) {
  try {
    const cart = await cartModel.updateItemQuantity(req.user.id, idParam(req.params.id), req.body.quantity);
    if (!cart) req.flash('danger', 'That item is not in your cart.');
  } catch (err) {
    if (!isClientError(err)) throw err;
    req.flash('danger', err.message);
  }
  res.redirect('/cart');
}

// POST /cart/items/:id/remove
async function remove(req, res) {
  const removed = await cartModel.removeItem(req.user.id, idParam(req.params.id));
  req.flash(removed ? 'info' : 'danger', removed ? 'Item removed from your cart.' : 'That item is not in your cart.');
  res.redirect('/cart');
}

// POST /cart/clear
async function clear(req, res) {
  await cartModel.clearCart(req.user.id);
  req.flash('info', 'Your cart is empty.');
  res.redirect('/cart');
}

// GET /checkout
async function checkoutForm(req, res) {
  const cart = await cartModel.getCart(req.user.id);
  if (!cart.items.length) {
    req.flash('warning', 'Your cart is empty.');
    return res.redirect('/shop');
  }
  res.render('checkout', { title: 'Checkout', cart, errors: [], values: {} });
}

// POST /checkout  { shippingAddress, paymentMethod }
// Places the order (stock check and deduction happen in one transaction) and pays it.
async function checkout(req, res) {
  const cart = await cartModel.getCart(req.user.id);
  if (!cart.items.length) {
    req.flash('warning', 'Your cart is empty.');
    return res.redirect('/shop');
  }

  const values = { shippingAddress: (req.body.shippingAddress || '').trim(), paymentMethod: req.body.paymentMethod };
  const errors = [];
  if (values.shippingAddress.length < 10) errors.push('Please enter your full shipping address (at least 10 characters)');
  if (values.shippingAddress.length > 500) errors.push('The shipping address is too long');
  if (!paymentsModel.METHODS.includes(values.paymentMethod)) errors.push('Please choose a payment method');

  if (errors.length) {
    return res.status(400).render('checkout', { title: 'Checkout', cart, errors, values });
  }

  try {
    const order = await ordersModel.createFromCart(req.user.id, { shippingAddress: values.shippingAddress });
    await paymentsModel.create(order.order_id, { amount: order.total_amount, method: values.paymentMethod });

    req.flash('success', `Thank you! Your order #${order.order_id} has been placed.`);
    res.redirect(`/orders/${order.order_id}`);
  } catch (err) {
    // e.g. someone else bought the last unit while this customer was typing
    if (!isClientError(err)) throw err;
    req.flash('danger', err.message);
    res.redirect('/cart');
  }
}

module.exports = { view, add, update, remove, clear, checkoutForm, checkout };
