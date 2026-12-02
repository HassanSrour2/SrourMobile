const pool = require('../db/pool');
const withTransaction = require('../db/transaction');
const httpError = require('../utils/httpError');
const productsModel = require('./products.model');

// Every product with its stock level, lowest stock first.
// low stock = stock_quantity <= low_stock_threshold (same rule as the low_stock_products view).
async function findAll() {
  const [rows] = await pool.query(
    `SELECT p.product_id, p.name, p.brand, p.image_url, c.name AS category,
            p.stock_quantity, p.low_stock_threshold,
            (p.stock_quantity <= p.low_stock_threshold) AS is_low
     FROM products p
     JOIN categories c ON c.category_id = p.category_id
     ORDER BY p.stock_quantity ASC, p.name`
  );
  return rows.map((row) => ({ ...row, is_low: Boolean(row.is_low) }));
}

async function findLowStock() {
  const [rows] = await pool.query('SELECT * FROM low_stock_products');
  return rows;
}

// Stock history of one product, newest first.
async function findMovements(productId) {
  const [rows] = await pool.query(
    `SELECT m.movement_id, m.order_id, m.quantity_change, m.reason, m.note, m.created_at,
            u.full_name AS user_name
     FROM stock_movements m
     LEFT JOIN users u ON u.user_id = m.user_id
     WHERE m.product_id = ?
     ORDER BY m.created_at DESC, m.movement_id DESC`,
    [productId]
  );
  return rows;
}

// Changes the stock and logs the movement in one transaction.
// Returns the updated product, or null when the product doesn't exist.
async function changeStock(productId, userId, change, reason, note) {
  const found = await withTransaction(async (conn) => {
    const [rows] = await conn.query(
      'SELECT stock_quantity FROM products WHERE product_id = ? FOR UPDATE',
      [productId]
    );
    if (!rows.length) return false;

    if (rows[0].stock_quantity + change < 0) {
      throw httpError(409, `Stock cannot go below zero (current stock: ${rows[0].stock_quantity})`);
    }

    await conn.query(
      'UPDATE products SET stock_quantity = stock_quantity + ? WHERE product_id = ?',
      [change, productId]
    );
    await conn.query(
      `INSERT INTO stock_movements (product_id, user_id, quantity_change, reason, note)
       VALUES (?, ?, ?, ?, ?)`,
      [productId, userId, change, reason, note || null]
    );
    return true;
  });

  return found ? productsModel.findById(productId) : null;
}

function restock(productId, userId, quantity, note) {
  const amount = Number(quantity);
  if (!Number.isInteger(amount) || amount < 1) {
    throw httpError(400, 'quantity must be a positive whole number');
  }
  return changeStock(productId, userId, amount, 'restock', note);
}

// quantityChange is positive or negative: damaged goods, a miscount...
function adjust(productId, userId, quantityChange, note) {
  const change = Number(quantityChange);
  if (!Number.isInteger(change) || change === 0) {
    throw httpError(400, 'quantityChange must be a non-zero whole number');
  }
  return changeStock(productId, userId, change, 'adjustment', note);
}

module.exports = { findAll, findLowStock, findMovements, restock, adjust };
