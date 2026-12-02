const { getDatabase, closeDatabase } = require('../db/database');

function main() {
  const userId = (process.argv[2] || '').trim();
  if (!userId) {
    console.error('Usage: npm run unblock <userid>');
    process.exit(1);
  }

  try {
    const db = getDatabase();
    const user = db.prepare('SELECT user_id, name, role, is_blocked, failed_attempts FROM users WHERE user_id = ?').get(userId);

    if (!user) {
      console.error(`User "${userId}" not found.`);
      process.exit(1);
    }

    db.prepare('UPDATE users SET failed_attempts = 0, is_blocked = 0 WHERE user_id = ?').run(userId);
    console.log(`Account "${userId}" (${user.role}) has been unblocked and failed attempts reset to 0.`);
  } catch (err) {
    console.error('Error unblocking user:', err.message);
    process.exit(1);
  } finally {
    closeDatabase();
  }
}

main();
