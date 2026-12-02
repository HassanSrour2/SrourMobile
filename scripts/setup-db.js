// npm run db:setup
//
// Runs db/schema.sql (drops and recreates the mobile_store database and all
// its tables) and then db/seed.sql (inserts the starting rows). Run it again
// any time to reset the data. It is the same pair of files you can run by hand
// in MySQL Workbench or DBeaver.
//
// It connects WITHOUT a database name, because schema.sql creates the database.
require('dotenv').config();

const fs = require('fs/promises');
const path = require('path');
const mysql = require('mysql2/promise');

const FILES = ['schema.sql', 'seed.sql'];

async function setupDatabase() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      // A .sql file holds many statements; mysql2 refuses to run more than
      // one per query unless this is switched on.
      multipleStatements: true,
      // MySQL 8 login on localhost, same reason as in db/pool.js.
      
    });

    for (const file of FILES) {
      const sql = await fs.readFile(path.join(__dirname, '..', 'db', file), 'utf8');
      await connection.query(sql);
      console.log(`Ran db/${file}`);
    }
    console.log('Database "mobile_store" is ready.');
  } catch (err) {
    console.error('Setup failed:', err.message);
    console.error('Check DB_HOST, DB_USER and DB_PASSWORD in .env, and that MySQL is running.');
    process.exitCode = 1;
  } finally {
    if (connection) await connection.end();
  }
}

setupDatabase();
