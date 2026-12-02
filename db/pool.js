const mysql = require('mysql2/promise');

// A pool keeps a handful of open connections to MySQL and lends one to
// each query, instead of opening a new connection per request. Every
// model requires this file.
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 10,

  // MySQL 8 logs users in with caching_sha2_password, which needs the server's
  // RSA public key when the connection is not encrypted. mysql2 refuses to
  // fetch it by default ("PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED"). That is safe for a
  // database on this same computer (localhost). If the database is ever on
  // another server, connect over TLS (the `ssl` option) instead.

  // MySQL DECIMAL (price, total_amount...) can hold more digits than a
  // JS number, so mysql2 normally returns it as a string. Our amounts
  // only ever have 2 decimals, so turning them back into numbers is safe.
  decimalNumbers: true,

  // DATETIME columns store no time zone. schema.sql saves times in UTC;
  // 'Z' tells mysql2 to read them back as UTC instead of local time.
  timezone: 'Z',
});

// Every connection works in UTC, so CURRENT_TIMESTAMP defaults in schema.sql
// and the 'Z' setting above agree. The pages convert to local time for display.
pool.pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

module.exports = pool;
