const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('../config');

let dbInstance = null;

/**
 * Initializes and returns the singleton SQLite database connection.
 * Automatically executes schema.sql and seeds initial data on first run.
 */
function getDatabase() {
  if (dbInstance) {
    return dbInstance;
  }

  const dbDir = path.dirname(config.DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  dbInstance = new Database(config.DB_PATH);
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('foreign_keys = ON');

  const schemaSql = fs.readFileSync(config.SCHEMA_PATH, 'utf8');
  dbInstance.exec(schemaSql);

  // Auto-seed on first run (when users table is empty)
  const userCount = dbInstance.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const { seedDatabase } = require('./seed');
    seedDatabase(dbInstance);
  }

  return dbInstance;
}

/**
 * Closes the singleton database connection (primarily for scripts/cleanup).
 */
function closeDatabase() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  getDatabase,
  closeDatabase
};
