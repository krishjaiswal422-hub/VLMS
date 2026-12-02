const path = require('path');
const express = require('express');
const session = require('express-session');
const config = require('./config');
const { getDatabase } = require('./db/database');

const authRoutes = require('./routes/authRoutes');
const videoRoutes = require('./routes/videoRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Initialize SQLite database (creates schema and seeds sample data on first run)
getDatabase();

// Core middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: config.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: config.SESSION_MAX_AGE_MS
    }
  })
);

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/admin', adminRoutes);

// Guard admin.html on the server side as well as API/UI (SRS 3.4 & 3.2.6)
app.get('/admin.html', (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect('/login.html');
  }
  if (req.session.user.role !== config.ROLES.ADMIN) {
    return res.status(403).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>403 Access Denied - VLMS</title>
  <link rel="stylesheet" href="/css/styles.css" />
</head>
<body>
  <main class="auth-wrapper">
    <section class="auth-card">
      <h1>403 - Access Denied</h1>
      <p class="alert alert-error">Only Administrators are authorized to access Video Management.</p>
      <a class="btn btn-primary" href="/dashboard.html">Return to Main Menu</a>
    </section>
  </main>
</body>
</html>`);
  }
  return next();
});

// Root route directs to dashboard if logged in, otherwise login page
app.get('/', (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect('/dashboard.html');
  }
  return res.redirect('/login.html');
});

// Serve static uploaded thumbnails and frontend pages
app.use('/uploads', express.static(config.UPLOADS_DIR));
app.use(express.static(config.FRONTEND_DIR));

// Unknown API routes return JSON 404
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Requested API endpoint was not found.' });
});

// Fallback for unknown HTML routes
app.use((req, res) => {
  res.status(404).sendFile(path.join(config.FRONTEND_DIR, 'login.html'));
});

// Global error handler — never expose stack traces (SRS 3.3.6)
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  if (req.path.startsWith('/api')) {
    return res.status(500).json({ error: 'An unexpected server error occurred.' });
  }
  return res.status(500).send('An unexpected error occurred.');
});

if (require.main === module) {
  app.listen(config.PORT, config.HOST, () => {
    const displayHost = config.HOST === '0.0.0.0' ? 'localhost' : config.HOST;
    console.log(`VLMS server running at http://${displayHost}:${config.PORT}`);
  });
}

module.exports = app;
