const pool = require('../db/pool');

// Numbers and short lists for the admin dashboard, all read-only.
async function getAdminSummary() {
  const [[counts]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM orders WHERE status IN ('pending','paid','processing')) AS open_orders,
       (SELECT COUNT(*) FROM repair_requests WHERE status NOT IN ('completed','cancelled')) AS open_repairs,
       (SELECT COUNT(*) FROM low_stock_products) AS low_stock,
       (SELECT COUNT(*) FROM users WHERE role = 'customer') AS customers,
       (SELECT COUNT(*) FROM products) AS products,
       (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status <> 'cancelled') AS revenue`
  );

  const [recentOrders] = await pool.query(
    `SELECT o.order_id, o.order_date, o.status, o.total_amount, u.full_name AS customer_name
     FROM orders o JOIN users u ON u.user_id = o.user_id
     ORDER BY o.order_date DESC, o.order_id DESC LIMIT 5`
  );
  const [recentRepairs] = await pool.query(
    `SELECT r.repair_id, r.created_at, r.status, r.brand, r.model, u.full_name AS customer_name
     FROM repair_requests r JOIN users u ON u.user_id = r.user_id
     ORDER BY r.created_at DESC, r.repair_id DESC LIMIT 5`
  );
  const [lowStock] = await pool.query('SELECT * FROM low_stock_products LIMIT 5');

  return {
    openOrders: Number(counts.open_orders),
    openRepairs: Number(counts.open_repairs),
    lowStock: Number(counts.low_stock),
    customers: Number(counts.customers),
    products: Number(counts.products),
    revenue: Number(counts.revenue),
    recentOrders,
    recentRepairs,
    lowStockProducts: lowStock,
  };
}

module.exports = { getAdminSummary };
