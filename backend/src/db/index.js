const { Pool } = require('pg');
const config = require('../config');

// Create PostgreSQL connection pool
const pool = new Pool({
  connectionString: config.databaseUrl,
});

// Handle unexpected database errors
pool.on('error', (err) => {
  console.error('Database error:', err);
  process.exit(-1);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
};

