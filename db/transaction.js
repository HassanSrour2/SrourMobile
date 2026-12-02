const pool = require('./pool');

// Runs several queries as one unit: either all of them are saved, or none.
// Used for checkout, cancelling an order, restock, adjust and payments, where
// products.stock_quantity and stock_movements must always change together.
//
//   await withTransaction(async (conn) => {
//     await conn.query('UPDATE products SET stock_quantity = stock_quantity + ? WHERE product_id = ?', [qty, id]);
//     await conn.query('INSERT INTO stock_movements (...) VALUES (...)', [...]);
//   });
//
// If the callback throws, everything it did is rolled back and the error
// is passed on (so the error handler can answer 4xx/5xx).
async function withTransaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = withTransaction;
