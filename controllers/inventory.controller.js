const inventoryModel = require('../models/inventory.model');

async function getAll(req, res) {
  const rows = req.query.low_stock === 'true'
    ? await inventoryModel.findLowStock()
    : await inventoryModel.findAll();
  res.json(rows);
}

async function getMovements(req, res) {
  const movements = await inventoryModel.findMovements(req.validatedId);
  res.json(movements);
}

async function restock(req, res) {
  const { quantity, note } = req.body;
  if (!quantity || quantity < 1) {
    return res.status(400).json({ error: 'quantity must be a positive number' });
  }
  const product = await inventoryModel.restock(req.validatedId, req.user.id, quantity, note);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
}

async function adjust(req, res) {
  const { quantityChange, note } = req.body;
  if (!quantityChange || !Number.isInteger(quantityChange)) {
    return res.status(400).json({ error: 'quantityChange must be a non-zero integer' });
  }
  const product = await inventoryModel.adjust(req.validatedId, req.user.id, quantityChange, note);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
}

module.exports = { getAll, getMovements, restock, adjust };
