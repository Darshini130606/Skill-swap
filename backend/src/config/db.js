const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'intern2db',
  password: process.env.DB_PASSWORD || 'Intern2@321',
  database: process.env.DB_NAME || 'intern2_db',
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_LIMIT || 10),
  namedPlaceholders: true
});

module.exports = pool;
