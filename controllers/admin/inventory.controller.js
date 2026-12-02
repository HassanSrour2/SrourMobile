const inventoryModel = require('../../models/inventory.model');
const productsModel = require('../../models/products.model');
const httpError = require('../../utils/httpError');
const { idParam, isClientError } = require('../../utils/pageHelpers');

// GET /admin/inventory?low_stock=true
async function list(req, res) {
  const lowOnly = req.query.low_stock === 'true';
  const all = await inventoryModel.findAll();
  const rows = lowOnly ? all.filter((row) => row.is_low) : all;
  res.render('admin/inventory', {
    title: 'Inventory', adminPage: 'inventory', rows, lowOnly, lowCount: all.filter((row) => row.is_low).length,
  });
}

// GET /admin/inventory/:id -- one product: restock / adjust forms and its stock history
async function detail(req, res) {
  const id = idParam(req.params.id);
  const product = id ? await productsModel.findById(id) : null;
  if (!product) throw httpError(404, 'We could not find that product.');
  const movements = await inventoryModel.findMovements(id);
  res.render('admin/inventory-product', { title: `Stock: ${product.name}`, adminPage: 'inventory', product, movements });
}

// POST /admin/inventory/:id/restock  { quantity, note }
async function restock(req, res) {
  const id = idParam(req.params.id);
  try {
    const product = id ? await inventoryModel.restock(id, req.user.id, req.body.quantity, req.body.note) : null;
    if (!product) throw httpError(404, 'We could not find that product.');
    req.flash('success', `Stock updated: ${product.stock_quantity} in stock.`);
  } catch (err) {
    if (!isClientError(err) || err.status === 404) throw err;
    req.flash('danger', err.message);
  }
  res.redirect(`/admin/inventory/${id}`);
}

// POST /admin/inventory/:id/adjust  { quantityChange, note }
async function adjust(req, res) {
  const id = idParam(req.params.id);
  try {
    const product = id ? await inventoryModel.adjust(id, req.user.id, req.body.quantityChange, req.body.note) : null;
    if (!product) throw httpError(404, 'We could not find that product.');
    req.flash('success', `Stock adjusted: ${product.stock_quantity} in stock.`);
  } catch (err) {
    if (!isClientError(err) || err.status === 404) throw err;
    req.flash('danger', err.message);
  }
  res.redirect(`/admin/inventory/${id}`);
}

module.exports = { list, detail, restock, adjust };
