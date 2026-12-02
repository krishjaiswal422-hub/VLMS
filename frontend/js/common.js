/* Shared Frontend Utilities for VLMS */

const VLMS = {
  /**
   * Wrapper around fetch with JSON parsing and unified error handling.
   */
  async apiFetch(url, options = {}) {
    const isFormData = options.body instanceof FormData;
    const defaultHeaders = isFormData ? {} : { 'Content-Type': 'application/json' };
    const config = {
      credentials: 'same-origin',
      headers: {
        ...defaultHeaders,
        ...(options.headers || {})
      },
      ...options
    };

    const response = await fetch(url, config);
    let data = {};
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await response.json();
    }

    if (response.status === 401 && !url.includes('/api/auth/login')) {
      window.location.href = '/login.html';
      throw new Error('Authentication required.');
    }

    if (!response.ok) {
      const err = new Error(data.error || 'Request failed.');
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data;
  },

  /**
   * Escapes HTML special characters to prevent XSS when inserting strings into templates.
   */
  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  /**
   * Truncates a description cleanly for card previews.
   */
  snippet(text, maxLen = 110) {
    const clean = String(text || '').trim();
    if (clean.length <= maxLen) return clean;
    return `${clean.slice(0, maxLen).trim()}...`;
  },

  /**
   * Renders a standard video card element HTML string with hover zoom & elevation.
   */
  renderVideoCard(video) {
    const title = this.escapeHtml(video.title);
    const category = this.escapeHtml(video.category_name);
    const desc = this.escapeHtml(this.snippet(video.description));
    const thumb = this.escapeHtml(video.thumbnail || '/uploads/thumbnails/default.svg');
    const duration = this.escapeHtml(video.duration);
    const metaLine = `${this.escapeHtml(video.genre)} &bull; ${this.escapeHtml(video.language)} &bull; ${this.escapeHtml(video.release_year)}`;

    return `
      <article class="video-card">
        <div class="video-thumb-wrap">
          <a class="video-thumb-link" href="/player.html?id=${encodeURIComponent(video.video_id)}" title="Play ${title}" aria-label="Play ${title}">
            <img class="video-thumb" src="${thumb}" alt="${title}" onerror="this.src='/uploads/thumbnails/default.svg'" />
            <span class="duration-pill">${duration}</span>
          </a>
        </div>
        <div class="video-card-body">
          <div class="video-card-meta">
            <span class="category-chip">${category}</span>
          </div>
          <h3 class="video-card-title">${title}</h3>
          <p class="video-card-sub">${metaLine}</p>
          <p class="video-card-snippet">${desc}</p>
          <div class="video-card-actions">
            <a class="btn btn-primary btn-sm video-details-btn" href="/video-details.html?id=${encodeURIComponent(video.video_id)}">View Details</a>
          </div>
        </div>
      </article>
    `;
  },

  /**
   * Verifies current session, populates clean navbar (logo thumbnail without VLMS text),
   * role-based links, logout handler, and consistent footer.
   */
  async initProtectedPage({ activeNav = '', adminOnly = false } = {}) {
    let user = null;
    try {
      const data = await this.apiFetch('/api/auth/me');
      user = data.user;
    } catch (err) {
      window.location.href = '/login.html';
      return null;
    }

    if (adminOnly && user.role !== 'Administrator') {
      document.body.innerHTML = `
        <main class="auth-wrapper">
          <section class="auth-card">
            <h1>403 - Access Denied</h1>
            <p class="alert alert-error">Only Administrators are authorized to access Video Management.</p>
            <a class="btn btn-primary" href="/dashboard.html">Return to Main Menu</a>
          </section>
        </main>
      `;
      return null;
    }

    const isAdmin = user.role === 'Administrator';
    const navContainer = document.getElementById('navbar');
    if (navContainer) {
      navContainer.innerHTML = `
        <div class="navbar-inner">
          <div class="navbar-left">
            <a class="navbar-brand" href="/dashboard.html" aria-label="VLMS Home">
              <img class="navbar-logo" src="/assets/vlms-logo.svg" alt="VLMS Logo" />
              <span class="navbar-brand-text">VLMS</span>
            </a>
            <div class="nav-links">
              <a href="/dashboard.html" class="${activeNav === 'dashboard' ? 'active' : ''}">Main Menu</a>
              <a href="/search.html" class="${activeNav === 'search' ? 'active' : ''}">Search Video</a>
              <a href="/category.html" class="${activeNav === 'category' ? 'active' : ''}">Browse by Category</a>
              ${isAdmin ? `<a href="/admin.html" class="${activeNav === 'admin' ? 'active' : ''}">Manage Videos</a>` : ''}
            </div>
          </div>
          <div class="nav-user">
            <span class="user-pill">
              <span class="user-dot" aria-hidden="true"></span>
              ${this.escapeHtml(user.name)} (${this.escapeHtml(user.role)})
            </span>
            <button id="logoutBtn" class="btn btn-outline btn-sm" type="button">Logout</button>
          </div>
        </div>
      `;

      const logoutBtn = document.getElementById('logoutBtn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
          try {
            await this.apiFetch('/api/auth/logout', { method: 'POST' });
          } catch (e) {
            // Ignore logout errors and redirect
          }
          window.location.href = '/login.html';
        });
      }
    }

    const footerContainer = document.getElementById('footer');
    if (footerContainer) {
      footerContainer.innerHTML = `
        <div class="footer-inner">
          <div class="footer-brand">
            <img src="/assets/vlms-logo.svg" alt="Video Library Logo" />
            <div>
              <p class="footer-title">Video Library Management System</p>
              <p class="footer-desc">Search, browse, inspect, and stream digital video records.</p>
            </div>
          </div>
          <div class="footer-links">
            <a href="/dashboard.html">Main Menu</a>
            <a href="/search.html">Search Video</a>
            <a href="/category.html">Browse by Category</a>
            ${isAdmin ? `<a href="/admin.html">Manage Videos</a>` : ''}
          </div>
        </div>
        <div class="footer-bottom">
          &copy; ${new Date().getFullYear()} Video Library Management System &bull; Software Engineering Mini-Project
        </div>
      `;
    }

    return user;
  },

  /**
   * Shows or hides a status/error alert element.
   */
  showAlert(elementId, message, type = 'error') {
    const el = document.getElementById(elementId);
    if (!el) return;
    if (!message) {
      el.className = 'alert hidden';
      el.textContent = '';
      return;
    }
    el.className = `alert alert-${type}`;
    el.textContent = message;
  }
};
