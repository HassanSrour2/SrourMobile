require('dotenv').config();

const { once } = require('events');
const app = require('./app');
const pool = require('./db/pool');

const PORT = process.env.PORT || 3000;

// Check the database BEFORE accepting requests -- better to fail fast
// with a clear message than to start and fail on every request.
async function startServer() {
  try {
    // The session cookie is signed with this secret. Without it, express-session
    // refuses to start -- with a less helpful message.
    if (!process.env.SESSION_SECRET) {
      throw new Error('SESSION_SECRET is missing from .env (any long random string will do, see .env.example)');
    }

    await pool.query('SELECT 1');
    console.log(`Connected to MySQL database "${process.env.DB_NAME}"`);

    const server = app.listen(PORT);
    await once(server, 'listening');
    console.log(`Srour Mobile running on http://localhost:${PORT}`);
  } catch (err) {
    console.error('Failed to start server:', err.message);
    console.error('Check the values in .env and that you ran: npm run db:setup');
    await pool.end();
    process.exit(1);
  }
}

startServer();
