const bcrypt = require('bcrypt');
const config = require('../config');
const { getDatabase } = require('../db/database');
const { sanitizeString } = require('../utils/validators');

/**
 * POST /api/auth/login (SRS 3.2.1)
 */
async function login(req, res) {
  try {
    const userId = sanitizeString(req.body.user_id);
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!userId || !password) {
      return res.status(400).json({ error: config.MESSAGES.LOGIN_INVALID });
    }

    const db = getDatabase();
    const user = db
      .prepare('SELECT user_id, name, password_hash, role, failed_attempts, is_blocked FROM users WHERE user_id = ?')
      .get(userId);

    if (!user) {
      return res.status(401).json({ error: config.MESSAGES.LOGIN_INVALID });
    }

    // Blocked account ALWAYS returns "Account Blocked" even if the password is correct (SRS 3.2.1)
    if (user.is_blocked === 1) {
      return res.status(403).json({ error: config.MESSAGES.ACCOUNT_BLOCKED });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      const nextAttempts = user.failed_attempts + 1;
      const shouldBlock = nextAttempts >= config.MAX_FAILED_LOGIN_ATTEMPTS ? 1 : 0;

      db.prepare('UPDATE users SET failed_attempts = ?, is_blocked = ? WHERE user_id = ?').run(
        nextAttempts,
        shouldBlock,
        user.user_id
      );

      if (shouldBlock === 1) {
        return res.status(403).json({ error: config.MESSAGES.ACCOUNT_BLOCKED });
      }
      return res.status(401).json({ error: config.MESSAGES.LOGIN_INVALID });
    }

    // Successful login resets failed_attempts counter
    db.prepare('UPDATE users SET failed_attempts = 0 WHERE user_id = ?').run(user.user_id);

    const sessionUser = {
      user_id: user.user_id,
      name: user.name,
      role: user.role
    };

    req.session.regenerate((regenErr) => {
      if (regenErr) {
        return res.status(500).json({ error: 'Unable to establish login session.' });
      }
      req.session.user = sessionUser;
      return res.json({
        message: config.MESSAGES.LOGIN_SUCCESS,
        user: sessionUser
      });
    });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.LOGIN_INVALID });
  }
}

/**
 * POST /api/auth/logout
 */
function logout(req, res) {
  try {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Unable to log out cleanly.' });
      }
      res.clearCookie('connect.sid');
      return res.json({ message: 'Logged out successfully.' });
    });
  } catch (err) {
    return res.status(500).json({ error: 'Unable to log out cleanly.' });
  }
}

/**
 * GET /api/auth/me
 */
function getCurrentUser(req, res) {
  try {
    return res.json({ user: req.user });
  } catch (err) {
    return res.status(500).json({ error: 'Unable to retrieve user session.' });
  }
}

module.exports = {
  login,
  logout,
  getCurrentUser
};
