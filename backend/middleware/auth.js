const config = require('../config');
const { getDatabase } = require('../db/database');

/**
 * Ensures the caller has a valid authenticated session and is not blocked.
 */
function requireAuth(req, res, next) {
  try {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    // Re-check block status in database so newly blocked accounts lose access immediately
    const db = getDatabase();
    const row = db
      .prepare('SELECT user_id, name, role, is_blocked FROM users WHERE user_id = ?')
      .get(req.session.user.user_id);

    if (!row) {
      req.session.destroy(() => {});
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    if (row.is_blocked === 1) {
      req.session.destroy(() => {});
      return res.status(403).json({ error: config.MESSAGES.ACCOUNT_BLOCKED });
    }

    req.user = {
      user_id: row.user_id,
      name: row.name,
      role: row.role
    };
    return next();
  } catch (err) {
    return res.status(500).json({ error: 'Unable to verify authentication session.' });
  }
}

/**
 * Enforces Administrator-only access (SRS 3.4 & 3.2.6).
 * Must be used after requireAuth (or handles unauthenticated requests too).
 */
function requireAdmin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  const user = req.user || req.session.user;
  if (user.role !== config.ROLES.ADMIN) {
    return res.status(403).json({
      error: 'Access Denied: Only Administrators can access video management.'
    });
  }

  return next();
}

module.exports = {
  requireAuth,
  requireAdmin
};
