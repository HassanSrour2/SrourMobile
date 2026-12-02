const productsModel = require('../models/products.model');

async function getAll(req, res) {
  const result = await productsModel.findAll(req.filters, req.listOptions);
  res.json(result);
}

async function getOne(req, res) {
  const product = await productsModel.findById(req.validatedId);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
}

const CREATE_FIELDS = ['categoryId', 'name', 'brand', 'price'];

async function create(req, res) {
  const missing = CREATE_FIELDS.filter((field) => req.body[field] === undefined);
  if (missing.length) {
    return res.status(400).json({ error: `Missing fields: ${missing.join(', ')}` });
  }
  const product = await productsModel.create(req.body);
  res.status(201).json(product);
}

// PATCH -- changes only the fields sent. stock_quantity is intentionally
// not one of them (see models/products.model.js); it changes only
// through /admin/inventory.
async function update(req, res) {
  const product = await productsModel.update(req.validatedId, req.body);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
}

async function remove(req, res) {
  const deleted = await productsModel.remove(req.validatedId);
  if (!deleted) return res.status(404).json({ error: 'Product not found' });
  res.status(204).end();
}

module.exports = { getAll, getOne, create, update, remove };
