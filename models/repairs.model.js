const pool = require('../db/pool');
const withTransaction = require('../db/transaction');
const { paginate } = require('../utils/paginate');

const REPAIR_LIST = `
  SELECT r.*, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
  FROM repair_requests r
  JOIN users u ON u.user_id = r.user_id`;

// filters: { status, userId }. userId narrows the list to one customer's requests.
async function findAll(filters = {}, listOptions) {
  const where = [];
  const params = [];
  if (filters.status) {
    where.push('r.status = ?');
    params.push(filters.status);
  }
  if (filters.userId) {
    where.push('r.user_id = ?');
    params.push(filters.userId);
  }

  const sql = REPAIR_LIST + (where.length ? ` WHERE ${where.join(' AND ')}` : '');
  const [rows] = await pool.query(sql, params);
  return listOptions ? paginate(rows, listOptions) : rows;
}

// One request with its status history. Pass { userId } so a customer can only
// open their own request: someone else's comes back as null (-> 404).
async function findById(repairId, { userId } = {}) {
  const [rows] = await pool.query(`${REPAIR_LIST} WHERE r.repair_id = ?`, [repairId]);
  const repair = rows[0];
  if (!repair || (userId && repair.user_id !== userId)) return null;

  const [updates] = await pool.query(
    `SELECT ru.update_id, ru.status, ru.note, ru.updated_at, a.full_name AS updated_by_name
     FROM repair_updates ru
     JOIN users a ON a.user_id = ru.updated_by
     WHERE ru.repair_id = ?
     ORDER BY ru.updated_at, ru.update_id`,
    [repairId]
  );
  return { ...repair, updates };
}

async function create(userId, { deviceType, brand, model, issueDescription }) {
  const [result] = await pool.query(
    `INSERT INTO repair_requests (user_id, device_type, brand, model, issue_description)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, deviceType, brand, model, issueDescription]
  );
  return findById(result.insertId);
}

// Admin: set the status and/or the estimated cost directly.
async function updateRequest(repairId, { status, estimatedCost }) {
  const sets = [];
  const params = [];
  if (status !== undefined) {
    sets.push('status = ?');
    params.push(status);
  }
  if (estimatedCost !== undefined) {
    sets.push('estimated_cost = ?');
    params.push(estimatedCost === '' ? null : estimatedCost);
  }
  if (sets.length) {
    params.push(repairId);
    await pool.query(`UPDATE repair_requests SET ${sets.join(', ')} WHERE repair_id = ?`, params);
  }
  return findById(repairId);
}

// Admin: post a status update. It is added to the history the customer sees
// AND becomes the request's current status, in one transaction.
async function addUpdate(repairId, adminId, { status, note }) {
  const found = await withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT repair_id FROM repair_requests WHERE repair_id = ? FOR UPDATE', [repairId]);
    if (!rows.length) return false;

    await conn.query(
      'INSERT INTO repair_updates (repair_id, updated_by, status, note) VALUES (?, ?, ?, ?)',
      [repairId, adminId, status, note || null]
    );
    await conn.query('UPDATE repair_requests SET status = ? WHERE repair_id = ?', [status, repairId]);
    return true;
  });

  return found ? findById(repairId) : null;
}

module.exports = { findAll, findById, create, updateRequest, addUpdate };
