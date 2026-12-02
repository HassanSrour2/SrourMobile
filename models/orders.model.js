const pool = require('../db/pool');
const withTransaction = require('../db/transaction');
const httpError = require('../utils/httpError');
const { paginate } = require('../utils/paginate');

const ORDER_LIST = `
  SELECT o.order_id, o.user_id, u.full_name AS customer_name, u.email AS customer_email,
         o.order_date, o.status, o.total_amount, o.shipping_address,
         (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.order_id) AS item_count
  FROM orders o
  JOIN users u ON u.user_id = o.user_id`;

// filters: { status, userId }. userId narrows the list to one customer's orders.
async function findAll(filters = {}, listOptions) {
  const where = [];
  const params = [];
  if (filters.status) {
    where.push('o.status = ?');
    params.push(filters.status);
  }
  if (filters.userId) {
    where.push('o.user_id = ?');
    params.push(filters.userId);
  }

  const sql = ORDER_LIST + (where.length ? ` WHERE ${where.join(' AND ')}` : '');
  const [rows] = await pool.query(sql, params);
  return listOptions ? paginate(rows, listOptions) : rows;
}

// One order with its items and payments. Pass { userId } to make sure it
// belongs to that customer: someone else's order comes back as null (-> 404).
async function findById(orderId, { userId } = {}) {
  const [orders] = await pool.query(`${ORDER_LIST} WHERE o.order_id = ?`, [orderId]);
  const order = orders[0];
  if (!order || (userId && order.user_id !== userId)) return null;

  const [items] = await pool.query(
    `SELECT oi.order_item_id, oi.product_id, oi.quantity, oi.unit_price,
            (oi.unit_price * oi.quantity) AS line_total, p.name, p.image_url
     FROM order_items oi
     JOIN products p ON p.product_id = oi.product_id
     WHERE oi.order_id = ?
     ORDER BY oi.order_item_id`,
    [orderId]
  );
  const [payments] = await pool.query('SELECT * FROM payments WHERE order_id = ? ORDER BY payment_id', [orderId]);

  return { ...order, items, payments };
}

// Checkout: turns the customer's cart into an order, all or nothing.
//   1. lock the cart's products and check every quantity against stock
//   2. insert the order and its items (unit_price = price right now)
//   3. lower stock_quantity and log a 'sale' movement per item
//   4. empty the cart
// If any step fails (not enough stock, a crash...), the whole thing is rolled back.
async function createFromCart(userId, { shippingAddress }) {
  const orderId = await withTransaction(async (conn) => {
    const [items] = await conn.query(
      `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock_quantity
       FROM carts c
       JOIN cart_items ci ON ci.cart_id = c.cart_id
       JOIN products p ON p.product_id = ci.product_id
       WHERE c.user_id = ?
       ORDER BY ci.product_id
       FOR UPDATE`,
      [userId]
    );
    if (!items.length) throw httpError(400, 'Your cart is empty');

    for (const item of items) {
      if (item.quantity > item.stock_quantity) {
        throw httpError(409, `Not enough stock for "${item.name}": only ${item.stock_quantity} left`);
      }
    }

    const total = Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100;

    const [order] = await conn.query(
      'INSERT INTO orders (user_id, total_amount, shipping_address) VALUES (?, ?, ?)',
      [userId, total, shippingAddress]
    );

    for (const item of items) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [order.insertId, item.product_id, item.quantity, item.price]
      );
      await conn.query(
        'UPDATE products SET stock_quantity = stock_quantity - ? WHERE product_id = ?',
        [item.quantity, item.product_id]
      );
      await conn.query(
        `INSERT INTO stock_movements (product_id, user_id, order_id, quantity_change, reason)
         VALUES (?, NULL, ?, ?, 'sale')`,
        [item.product_id, order.insertId, -item.quantity]
      );
    }

    await conn.query(
      'DELETE ci FROM cart_items ci JOIN carts c ON c.cart_id = ci.cart_id WHERE c.user_id = ?',
      [userId]
    );

    return order.insertId;
  });

  return findById(orderId);
}

// Admin: change the status.
//  - cancelling puts every item back in stock (a 'return' movement each) and
//    refunds a completed payment / fails a pending one
//  - a cancelled order can never be reopened (its stock was already returned)
//  - delivering a cash-on-delivery order marks its payment as collected
async function updateStatus(orderId, status, adminId) {
  const found = await withTransaction(async (conn) => {
    const [orders] = await conn.query('SELECT status FROM orders WHERE order_id = ? FOR UPDATE', [orderId]);
    if (!orders.length) return false;
    const current = orders[0].status;

    if (current === 'cancelled' && status !== 'cancelled') {
      throw httpError(409, 'A cancelled order cannot be reopened');
    }

    if (status === 'cancelled' && current !== 'cancelled') {
      const [items] = await conn.query(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ? ORDER BY product_id',
        [orderId]
      );
      for (const item of items) {
        await conn.query(
          'UPDATE products SET stock_quantity = stock_quantity + ? WHERE product_id = ?',
          [item.quantity, item.product_id]
        );
        await conn.query(
          `INSERT INTO stock_movements (product_id, user_id, order_id, quantity_change, reason, note)
           VALUES (?, ?, ?, ?, 'return', 'Order cancelled')`,
          [item.product_id, adminId, orderId, item.quantity]
        );
      }
      await conn.query(
        `UPDATE payments
         SET status = CASE WHEN status = 'completed' THEN 'refunded' ELSE 'failed' END
         WHERE order_id = ? AND status IN ('completed', 'pending')`,
        [orderId]
      );
    }

    if (status === 'paid' || status === 'delivered') {
      await conn.query(
        `UPDATE payments SET status = 'completed', paid_at = UTC_TIMESTAMP()
         WHERE order_id = ? AND status = 'pending' AND method = 'cash_on_delivery'`,
        [orderId]
      );
    }

    await conn.query('UPDATE orders SET status = ? WHERE order_id = ?', [status, orderId]);
    return true;
  });

  return found ? findById(orderId) : null;
}

module.exports = { findAll, findById, createFromCart, updateStatus };
