document.addEventListener('DOMContentLoaded', async () => {
  const user = await VLMS.initProtectedPage({ activeNav: '' });
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  const videoId = params.get('id');
  const container = document.getElementById('detailsContainer');

  if (!videoId) {
    VLMS.showAlert('detailsMessage', 'Video Not Found', 'error');
    return;
  }

  try {
    const data = await VLMS.apiFetch(`/api/videos/${encodeURIComponent(videoId)}`);
    const v = data.video;

    container.classList.remove('hidden');
    container.innerHTML = `
      <div class="details-layout">
        <div>
          <img
            class="details-thumb"
            src="${VLMS.escapeHtml(v.thumbnail || '/uploads/thumbnails/default.svg')}"
            alt="${VLMS.escapeHtml(v.title)}"
            onerror="this.src='/uploads/thumbnails/default.svg'"
          />
        </div>
        <div>
          <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap; margin-bottom:0.5rem;">
            <span class="category-chip">${VLMS.escapeHtml(v.category_name)}</span>
          </div>
          <h1 style="margin:0 0 0.75rem;">${VLMS.escapeHtml(v.title)}</h1>
          <p style="margin:0 0 1rem; color:var(--text-muted);">${VLMS.escapeHtml(v.description)}</p>

          <table class="details-table">
            <tbody>
              <tr><th>Category</th><td>${VLMS.escapeHtml(v.category_name)}</td></tr>
              <tr><th>Genre</th><td>${VLMS.escapeHtml(v.genre)}</td></tr>
              <tr><th>Language</th><td>${VLMS.escapeHtml(v.language)}</td></tr>
              <tr><th>Director</th><td>${VLMS.escapeHtml(v.director)}</td></tr>
              <tr><th>Release Year</th><td>${VLMS.escapeHtml(v.release_year)}</td></tr>
              <tr><th>Duration</th><td>${VLMS.escapeHtml(v.duration)}</td></tr>
            </tbody>
          </table>

          <div style="display:flex; gap:0.75rem; flex-wrap:wrap;">
            <a class="btn btn-primary" href="/player.html?id=${encodeURIComponent(v.video_id)}">Play Video</a>
            <a class="btn btn-secondary" href="/category.html?category=${encodeURIComponent(v.category_name)}">More in ${VLMS.escapeHtml(v.category_name)}</a>
            ${user.role === 'Administrator' ? `<button id="adminDeleteBtn" type="button" class="btn btn-danger">Delete Video</button>` : ''}
          </div>
        </div>
      </div>
    `;

    const adminDeleteBtn = document.getElementById('adminDeleteBtn');
    if (adminDeleteBtn) {
      adminDeleteBtn.addEventListener('click', async () => {
        if (!window.confirm(`Are you sure you want to delete "${v.title}"?`)) return;
        try {
          const res = await VLMS.apiFetch(`/api/admin/videos/${encodeURIComponent(v.video_id)}`, {
            method: 'DELETE'
          });
          container.classList.add('hidden');
          VLMS.showAlert('detailsMessage', res.message || 'Video record deleted successfully.', 'success');
          setTimeout(() => {
            window.location.href = '/dashboard.html';
          }, 700);
        } catch (err) {
          VLMS.showAlert('detailsMessage', err.message || 'Unable to delete video.', 'error');
        }
      });
    }
  } catch (err) {
    if (err.status === 404) {
      VLMS.showAlert('detailsMessage', err.message || 'Video Not Found', 'error');
    } else {
      VLMS.showAlert('detailsMessage', 'Unable to Load Video Details', 'error');
    }
  }
});
