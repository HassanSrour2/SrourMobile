const cartModel = require('../models/cart.model');

async function getCart(req, res) {
  const cart = await cartModel.getCart(req.user.id);
  res.json(cart);
}

async function addItem(req, res) {
  const { productId, quantity } = req.body;
  if (!productId || !quantity || quantity < 1) {
    return res.status(400).json({ error: 'productId and a positive quantity are required' });
  }
  const cart = await cartModel.addItem(req.user.id, productId, quantity);
  res.status(201).json(cart);
}

async function updateItem(req, res) {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) {
    return res.status(400).json({ error: 'quantity must be a positive number' });
  }
  const cart = await cartModel.updateItemQuantity(req.user.id, req.validatedId, quantity);
  if (!cart) return res.status(404).json({ error: 'Cart item not found' });
  res.json(cart);
}

async function removeItem(req, res) {
  const removed = await cartModel.removeItem(req.user.id, req.validatedId);
  if (!removed) return res.status(404).json({ error: 'Cart item not found' });
  res.status(204).end();
}

async function clearCart(req, res) {
  await cartModel.clearCart(req.user.id);
  res.status(204).end();
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
