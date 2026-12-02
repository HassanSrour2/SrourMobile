const categoriesModel = require('../models/categories.model');

async function getAll(req, res) {
  const categories = await categoriesModel.findAll();
  res.json(categories);
}

async function create(req, res) {
  if (!req.body.name) return res.status(400).json({ error: 'name is required' });
  const category = await categoriesModel.create({ name: req.body.name });
  res.status(201).json(category);
}

async function rename(req, res) {
  if (!req.body.name) return res.status(400).json({ error: 'name is required' });
  const category = await categoriesModel.rename(req.validatedId, req.body.name);
  if (!category) return res.status(404).json({ error: 'Category not found' });
  res.json(category);
}

async function remove(req, res) {
  const deleted = await categoriesModel.remove(req.validatedId);
  if (!deleted) return res.status(404).json({ error: 'Category not found' });
  res.status(204).end();
}

module.exports = { getAll, create, rename, remove };
