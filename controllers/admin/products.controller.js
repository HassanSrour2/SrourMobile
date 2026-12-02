const productsModel = require('../../models/products.model');
const categoriesModel = require('../../models/categories.model');
const httpError = require('../../utils/httpError');
const { pageNumber, idParam, text } = require('../../utils/pageHelpers');

// Reads and checks the product form. Returns { errors, data }; data uses the
// camelCase names the products model expects.
function readProductForm(body, { isNew }) {
  const errors = [];
  const data = {
    categoryId: Number(body.categoryId),
    name: (body.name || '').trim(),
    brand: (body.brand || '').trim(),
    description: (body.description || '').trim(),
    price: body.price === '' || body.price === undefined ? NaN : Number(body.price),
    lowStockThreshold: body.lowStockThreshold === '' || body.lowStockThreshold === undefined ? 5 : Number(body.lowStockThreshold),
    imageUrl: (body.imageUrl || '').trim(),
  };

  if (!Number.isInteger(data.categoryId) || data.categoryId < 1) errors.push('Please choose a category');
  if (!data.name) errors.push('Name is required');
  else if (data.name.length > 150) errors.push('Name is too long (150 characters at most)');
  if (!data.brand) errors.push('Brand is required');
  else if (data.brand.length > 50) errors.push('Brand is too long (50 characters at most)');
  if (!Number.isFinite(data.price) || data.price < 0) errors.push('Price must be a number, 0 or more');
  if (!Number.isInteger(data.lowStockThreshold) || data.lowStockThreshold < 0) {
    errors.push('Low-stock alert must be a whole number, 0 or more');
  }
  if (data.imageUrl.length > 255) errors.push('Image path is too long (255 characters at most)');

  // Stock can only be typed in when the product is created. After that it changes
  // only through Inventory, so every change is logged.
  if (isNew) {
    data.stockQuantity = body.stockQuantity === '' || body.stockQuantity === undefined ? 0 : Number(body.stockQuantity);
    if (!Number.isInteger(data.stockQuantity) || data.stockQuantity < 0) {
      errors.push('Starting stock must be a whole number, 0 or more');
    }
  }
  return { errors, data };
}

// GET /admin/products?search=&category=&page=
async function list(req, res) {
  const filters = { search: text(req.query.search), category: text(req.query.category) };
  const [result, categories] = await Promise.all([
    productsModel.findAll(filters, { page: pageNumber(req.query.page), limit: 12, sortBy: 'product_id', order: 'desc' }),
    categoriesModel.findAll(),
  ]);
  res.render('admin/products', {
    title: 'Products', adminPage: 'products', result, categories, filters,
    query: { search: filters.search, category: filters.category },
  });
}

// GET /admin/products/new
async function newForm(req, res) {
  const categories = await categoriesModel.findAll();
  res.render('admin/product-form', {
    title: 'Add a product', adminPage: 'products', categories, product: null, errors: [], values: {},
  });
}

// POST /admin/products
async function create(req, res) {
  const { errors, data } = readProductForm(req.body, { isNew: true });
  if (errors.length) {
    const categories = await categoriesModel.findAll();
    return res.status(400).render('admin/product-form', {
      title: 'Add a product', adminPage: 'products', categories, product: null, errors, values: req.body,
    });
  }
  const product = await productsModel.create(data, req.user.id);
  req.flash('success', `"${product.name}" was added.`);
  res.redirect('/admin/products');
}

// GET /admin/products/:id/edit
async function editForm(req, res) {
  const id = idParam(req.params.id);
  const product = id ? await productsModel.findById(id) : null;
  if (!product) throw httpError(404, 'We could not find that product.');
  const categories = await categoriesModel.findAll();
  res.render('admin/product-form', {
    title: `Edit ${product.name}`, adminPage: 'products', categories, product, errors: [], values: {},
  });
}

// POST /admin/products/:id
async function update(req, res) {
  const id = idParam(req.params.id);
  const product = id ? await productsModel.findById(id) : null;
  if (!product) throw httpError(404, 'We could not find that product.');

  const { errors, data } = readProductForm(req.body, { isNew: false });
  if (errors.length) {
    const categories = await categoriesModel.findAll();
    return res.status(400).render('admin/product-form', {
      title: `Edit ${product.name}`, adminPage: 'products', categories, product, errors, values: req.body,
    });
  }
  await productsModel.update(id, data);
  req.flash('success', `"${data.name}" was saved.`);
  res.redirect('/admin/products');
}

// POST /admin/products/:id/delete
async function remove(req, res) {
  const id = idParam(req.params.id);
  const product = id ? await productsModel.findById(id) : null;
  if (!product) throw httpError(404, 'We could not find that product.');

  try {
    await productsModel.remove(id);
    req.flash('success', `"${product.name}" was deleted.`);
  } catch (err) {
    // Products that were ordered can't be deleted (order history must stay intact).
    if (err.code !== 'ER_ROW_IS_REFERENCED_2') throw err;
    req.flash('danger', `"${product.name}" is part of past orders, so it cannot be deleted. Set its stock to zero instead.`);
  }
  res.redirect('/admin/products');
}

module.exports = { list, newForm, create, editForm, update, remove };
