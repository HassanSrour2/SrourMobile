const pool = require('../db/pool');
const withTransaction = require('../db/transaction');
const httpError = require('../utils/httpError');

const METHODS = ['card', 'cash_on_delivery'];

async function findByOrder(orderId) {
  const [rows] = await pool.query('SELECT * FROM payments WHERE order_id = ? ORDER BY payment_id', [orderId]);
  return rows;
}

// Card: the payment is completed at once (this project has no real card
// gateway) and a pending order becomes "paid".
// Cash on delivery: the payment stays "pending" until the order is delivered.
async function create(orderId, { amount, method }) {
  if (!METHODS.includes(method)) {
    throw httpError(400, `method must be one of: ${METHODS.join(', ')}`);
  }

  const paymentId = await withTransaction(async (conn) => {
    const [orders] = await conn.query(
      'SELECT status, total_amount FROM orders WHERE order_id = ? FOR UPDATE',
      [orderId]
    );
    if (!orders.length) throw httpError(404, 'Order not found');
    const order = orders[0];

    if (order.status === 'cancelled') throw httpError(409, 'This order was cancelled');

    const [paid] = await conn.query(
      "SELECT payment_id FROM payments WHERE order_id = ? AND status = 'completed'",
      [orderId]
    );
    if (paid.length) throw httpError(409, 'This order is already paid');

    // Compare in cents so 0.1 + 0.2 style rounding can never reject a valid amount.
    if (Math.round(Number(amount) * 100) !== Math.round(order.total_amount * 100)) {
      throw httpError(400, `amount must equal the order total (${order.total_amount.toFixed(2)})`);
    }

    const isCard = method === 'card';
    const [result] = await conn.query(
      `INSERT INTO payments (order_id, amount, method, status, paid_at)
       VALUES (?, ?, ?, ?, ${isCard ? 'UTC_TIMESTAMP()' : 'NULL'})`,
      [orderId, order.total_amount, method, isCard ? 'completed' : 'pending']
    );

    if (isCard && order.status === 'pending') {
      await conn.query("UPDATE orders SET status = 'paid' WHERE order_id = ?", [orderId]);
    }
    return result.insertId;
  });

  const [rows] = await pool.query('SELECT * FROM payments WHERE payment_id = ?', [paymentId]);
  return rows[0];
}

module.exports = { METHODS, findByOrder, create };
