const pool = require('../db/pool');
const httpError = require('../utils/httpError');

function toQuantity(value) {
  const quantity = Number(value);
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw httpError(400, 'quantity must be a positive whole number');
  }
  return quantity;
}

// Every customer has exactly one cart (carts.user_id is UNIQUE). It is
// created the first time it is needed, so registering needs no extra step.
async function ensureCart(userId) {
  await pool.query('INSERT IGNORE INTO carts (user_id) VALUES (?)', [userId]);
  const [rows] = await pool.query('SELECT cart_id FROM carts WHERE user_id = ?', [userId]);
  return rows[0].cart_id;
}

async function getCart(userId) {
  const cartId = await ensureCart(userId);
  const [items] = await pool.query(
    `SELECT ci.cart_item_id, ci.product_id, ci.quantity,
            p.name, p.brand, p.price, p.image_url, p.stock_quantity,
            (p.price * ci.quantity) AS line_total
     FROM cart_items ci
     JOIN products p ON p.product_id = ci.product_id
     WHERE ci.cart_id = ?
     ORDER BY ci.cart_item_id`,
    [cartId]
  );

  const total = Math.round(items.reduce((sum, item) => sum + item.line_total, 0) * 100) / 100;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  return { cart_id: cartId, items, total, item_count: itemCount };
}

// Number of items in the cart, for the badge in the navbar.
async function countItems(userId) {
  const [rows] = await pool.query(
    `SELECT COALESCE(SUM(ci.quantity), 0) AS item_count
     FROM carts c
     JOIN cart_items ci ON ci.cart_id = c.cart_id
     WHERE c.user_id = ?`,
    [userId]
  );
  return Number(rows[0].item_count);
}

async function addItem(userId, productId, quantity) {
  const wanted = toQuantity(quantity);

  const [products] = await pool.query('SELECT name, stock_quantity FROM products WHERE product_id = ?', [productId]);
  if (!products.length) throw httpError(404, 'Product not found');
  const product = products[0];

  const cartId = await ensureCart(userId);
  const [existing] = await pool.query(
    'SELECT quantity FROM cart_items WHERE cart_id = ? AND product_id = ?',
    [cartId, productId]
  );
  const newQuantity = (existing.length ? existing[0].quantity : 0) + wanted;

  if (newQuantity > product.stock_quantity) {
    throw httpError(409, `Only ${product.stock_quantity} of "${product.name}" in stock`);
  }

  // Adding the same product again raises the quantity instead of adding a second row.
  await pool.query(
    `INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)`,
    [cartId, productId, newQuantity]
  );
  return getCart(userId);
}

// Returns null when the item is not in THIS customer's cart.
async function updateItemQuantity(userId, cartItemId, quantity) {
  const wanted = toQuantity(quantity);

  const [rows] = await pool.query(
    `SELECT ci.cart_item_id, p.name, p.stock_quantity
     FROM cart_items ci
     JOIN carts c ON c.cart_id = ci.cart_id
     JOIN products p ON p.product_id = ci.product_id
     WHERE ci.cart_item_id = ? AND c.user_id = ?`,
    [cartItemId, userId]
  );
  if (!rows.length) return null;

  if (wanted > rows[0].stock_quantity) {
    throw httpError(409, `Only ${rows[0].stock_quantity} of "${rows[0].name}" in stock`);
  }

  await pool.query('UPDATE cart_items SET quantity = ? WHERE cart_item_id = ?', [wanted, cartItemId]);
  return getCart(userId);
}

async function removeItem(userId, cartItemId) {
  const [result] = await pool.query(
    `DELETE ci FROM cart_items ci
     JOIN carts c ON c.cart_id = ci.cart_id
     WHERE ci.cart_item_id = ? AND c.user_id = ?`,
    [cartItemId, userId]
  );
  return result.affectedRows > 0;
}

async function clearCart(userId) {
  await pool.query(
    `DELETE ci FROM cart_items ci
     JOIN carts c ON c.cart_id = ci.cart_id
     WHERE c.user_id = ?`,
    [userId]
  );
}

module.exports = { getCart, countItems, addItem, updateItemQuantity, removeItem, clearCart };
