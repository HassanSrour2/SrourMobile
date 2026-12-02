const pool = require('../db/pool');
const withTransaction = require('../db/transaction');
const { paginate } = require('../utils/paginate');

const SELECT_PRODUCT = `
  SELECT p.*, c.name AS category
  FROM products p
  JOIN categories c ON c.category_id = p.category_id`;

// Filters (all optional): category (name), brand, minPrice, maxPrice, search.
// Filtering happens in SQL; sorting and slicing the page happens in paginate().
async function findAll(filters = {}, listOptions) {
  const where = [];
  const params = [];

  if (filters.category) {
    where.push('LOWER(c.name) = LOWER(?)');
    params.push(filters.category);
  }
  if (filters.brand) {
    where.push('LOWER(p.brand) = LOWER(?)');
    params.push(filters.brand);
  }
  if (filters.minPrice !== undefined) {
    where.push('p.price >= ?');
    params.push(filters.minPrice);
  }
  if (filters.maxPrice !== undefined) {
    where.push('p.price <= ?');
    params.push(filters.maxPrice);
  }
  if (filters.search) {
    where.push('(p.name LIKE ? OR p.brand LIKE ? OR p.description LIKE ?)');
    const like = `%${filters.search}%`;
    params.push(like, like, like);
  }

  const sql = SELECT_PRODUCT + (where.length ? ` WHERE ${where.join(' AND ')}` : '');
  const [rows] = await pool.query(sql, params);
  return listOptions ? paginate(rows, listOptions) : rows;
}

async function findById(id) {
  const [rows] = await pool.query(`${SELECT_PRODUCT} WHERE p.product_id = ?`, [id]);
  return rows[0] || null;
}

// Most sold first (cancelled orders do not count). With no sales yet, the
// order falls back to product_id, so the home page is never empty.
async function findBestSellers(limit = 3) {
  const [rows] = await pool.query(
    `SELECT p.*, c.name AS category,
            COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN oi.quantity END), 0) AS units_sold
     FROM products p
     JOIN categories c ON c.category_id = p.category_id
     LEFT JOIN order_items oi ON oi.product_id = p.product_id
     LEFT JOIN orders o ON o.order_id = oi.order_id
     GROUP BY p.product_id, c.name
     ORDER BY units_sold DESC, p.product_id ASC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

async function findBrands() {
  const [rows] = await pool.query('SELECT DISTINCT brand FROM products ORDER BY brand');
  return rows.map((row) => row.brand);
}

// Any starting stock is logged as a restock movement, so stock_movements
// stays the complete history of products.stock_quantity.
async function create(data, userId = null) {
  const stock = Number(data.stockQuantity) || 0;

  const productId = await withTransaction(async (conn) => {
    const [result] = await conn.query(
      `INSERT INTO products
         (category_id, name, brand, description, price, stock_quantity, low_stock_threshold, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.categoryId,
        data.name,
        data.brand,
        data.description || null,
        data.price,
        stock,
        data.lowStockThreshold === undefined || data.lowStockThreshold === '' ? 5 : data.lowStockThreshold,
        data.imageUrl || null,
      ]
    );
    if (stock > 0) {
      await conn.query(
        `INSERT INTO stock_movements (product_id, user_id, quantity_change, reason, note)
         VALUES (?, ?, ?, 'restock', 'Opening stock')`,
        [result.insertId, userId, stock]
      );
    }
    return result.insertId;
  });

  return findById(productId);
}

// Only the fields listed here can be edited. stock_quantity is NOT one of
// them: stock changes only through the inventory model, so every change is logged.
const EDITABLE = {
  categoryId: 'category_id',
  name: 'name',
  brand: 'brand',
  description: 'description',
  price: 'price',
  lowStockThreshold: 'low_stock_threshold',
  imageUrl: 'image_url',
};

async function update(id, data) {
  const sets = [];
  const params = [];
  for (const [field, column] of Object.entries(EDITABLE)) {
    if (data[field] !== undefined) {
      sets.push(`${column} = ?`);
      params.push(data[field] === '' ? null : data[field]);
    }
  }
  if (sets.length) {
    params.push(id);
    await pool.query(`UPDATE products SET ${sets.join(', ')} WHERE product_id = ?`, params);
  }
  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM products WHERE product_id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, findBestSellers, findBrands, create, update, remove };
