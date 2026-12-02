const categoriesModel = require('../../models/categories.model');
const httpError = require('../../utils/httpError');
const { idParam } = require('../../utils/pageHelpers');

// GET /admin/categories
async function list(req, res) {
  const categories = await categoriesModel.findAllWithCounts();
  res.render('admin/categories', { title: 'Categories', adminPage: 'categories', categories });
}

function readName(body) {
  const name = (body.name || '').trim();
  if (!name) return { error: 'The category name is required' };
  if (name.length > 50) return { error: 'The category name is too long (50 characters at most)' };
  return { name };
}

// POST /admin/categories
async function create(req, res) {
  const { name, error } = readName(req.body);
  if (error) {
    req.flash('danger', error);
    return res.redirect('/admin/categories');
  }
  try {
    await categoriesModel.create({ name });
    req.flash('success', `Category "${name}" was added.`);
  } catch (err) {
    if (err.code !== 'ER_DUP_ENTRY') throw err;
    req.flash('danger', `A category called "${name}" already exists.`);
  }
  res.redirect('/admin/categories');
}

// POST /admin/categories/:id
async function rename(req, res) {
  const id = idParam(req.params.id);
  if (!id || !(await categoriesModel.findById(id))) throw httpError(404, 'We could not find that category.');

  const { name, error } = readName(req.body);
  if (error) {
    req.flash('danger', error);
    return res.redirect('/admin/categories');
  }
  try {
    await categoriesModel.rename(id, name);
    req.flash('success', 'Category renamed.');
  } catch (err) {
    if (err.code !== 'ER_DUP_ENTRY') throw err;
    req.flash('danger', `A category called "${name}" already exists.`);
  }
  res.redirect('/admin/categories');
}

// POST /admin/categories/:id/delete
async function remove(req, res) {
  const id = idParam(req.params.id);
  const category = id ? await categoriesModel.findById(id) : null;
  if (!category) throw httpError(404, 'We could not find that category.');

  try {
    await categoriesModel.remove(id);
    req.flash('success', `Category "${category.name}" was deleted.`);
  } catch (err) {
    if (err.code !== 'ER_ROW_IS_REFERENCED_2') throw err;
    req.flash('danger', `"${category.name}" still has products. Move or delete them first.`);
  }
  res.redirect('/admin/categories');
}

module.exports = { list, create, rename, remove };
