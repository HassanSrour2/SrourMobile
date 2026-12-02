const pool = require('../db/pool');
const { paginate } = require('../utils/paginate');

// Never select password_hash except in findByEmail (login needs it).
const PUBLIC_FIELDS = 'user_id, full_name, email, phone, role, created_at';

async function findByEmail(email) {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE user_id = ?`, [id]);
  return rows[0] || null;
}

async function create({ fullName, email, passwordHash, phone }) {
  // role is not an argument on purpose: new accounts are always customers.
  const [result] = await pool.query(
    'INSERT INTO users (full_name, email, password_hash, phone) VALUES (?, ?, ?, ?)',
    [fullName, email, passwordHash, phone]
  );
  return findById(result.insertId);
}

async function findAll(filters = {}, listOptions) {
  const params = [];
  let sql = `SELECT ${PUBLIC_FIELDS} FROM users`;
  if (filters.role) {
    sql += ' WHERE role = ?';
    params.push(filters.role);
  }
  const [rows] = await pool.query(sql, params);
  return listOptions ? paginate(rows, listOptions) : rows;
}

async function updateRole(id, role) {
  await pool.query('UPDATE users SET role = ? WHERE user_id = ?', [role, id]);
  return findById(id);
}

module.exports = { findByEmail, findById, create, findAll, updateRole };
