const pool = require('../db/pool');

async function findAll() {
  const [rows] = await pool.query('SELECT category_id, name FROM categories ORDER BY category_id');
  return rows;
}

// For the admin page: how many products each category holds.
async function findAllWithCounts() {
  const [rows] = await pool.query(
    `SELECT c.category_id, c.name, COUNT(p.product_id) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.category_id
     GROUP BY c.category_id, c.name
     ORDER BY c.category_id`
  );
  return rows;
}

// For the home page: each category with the picture of its first product.
async function findAllWithImage() {
  const [rows] = await pool.query(
    `SELECT c.category_id, c.name,
            (SELECT p.image_url FROM products p
             WHERE p.category_id = c.category_id AND p.image_url IS NOT NULL
             ORDER BY p.product_id LIMIT 1) AS image_url
     FROM categories c
     ORDER BY c.category_id`
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query('SELECT category_id, name FROM categories WHERE category_id = ?', [id]);
  return rows[0] || null;
}

async function create({ name }) {
  const [result] = await pool.query('INSERT INTO categories (name) VALUES (?)', [name]);
  return findById(result.insertId);
}

async function rename(id, name) {
  await pool.query('UPDATE categories SET name = ? WHERE category_id = ?', [name, id]);
  return findById(id);
}

// MySQL refuses (ER_ROW_IS_REFERENCED_2 -> 409) while the category still has products.
async function remove(id) {
  const [result] = await pool.query('DELETE FROM categories WHERE category_id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findAllWithCounts, findAllWithImage, findById, create, rename, remove };
