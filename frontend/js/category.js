document.addEventListener('DOMContentLoaded', async () => {
  const user = await VLMS.initProtectedPage({ activeNav: 'category' });
  if (!user) return;

  const tabsContainer = document.getElementById('categoryTabs');
  const videosGrid = document.getElementById('categoryVideos');
  let categories = [];

  async function loadCategoryVideos(identifier, updateUrl = true) {
    VLMS.showAlert('categoryMessage', '', 'info');
    videosGrid.innerHTML = '';

    // Highlight active tab
    tabsContainer.querySelectorAll('.category-tab').forEach((btn) => {
      const matches =
        btn.dataset.id === String(identifier) ||
        btn.dataset.name.toLowerCase() === String(identifier).toLowerCase();
      btn.classList.toggle('active', matches);
    });

    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set('category', identifier);
      window.history.replaceState({}, '', url.toString());
    }

    try {
      const data = await VLMS.apiFetch(`/api/categories/${encodeURIComponent(identifier)}/videos`);
      if (!data.videos || data.videos.length === 0) {
        VLMS.showAlert('categoryMessage', data.message || 'No Videos Available in This Category', 'error');
        return;
      }

      videosGrid.innerHTML = data.videos.map((v) => VLMS.renderVideoCard(v)).join('');
    } catch (err) {
      if (err.status === 404) {
        VLMS.showAlert('categoryMessage', err.message || 'Category Not Found', 'error');
      } else {
        VLMS.showAlert('categoryMessage', err.message || 'Unable to Load Category', 'error');
      }
    }
  }

  try {
    const data = await VLMS.apiFetch('/api/categories');
    categories = data.categories || [];

    tabsContainer.innerHTML = categories
      .map(
        (cat) => `
        <button
          type="button"
          class="category-tab"
          data-id="${VLMS.escapeHtml(cat.category_id)}"
          data-name="${VLMS.escapeHtml(cat.name)}"
        >
          ${VLMS.escapeHtml(cat.name)} (${cat.video_count})
        </button>
      `
      )
      .join('');

    tabsContainer.querySelectorAll('.category-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        loadCategoryVideos(btn.dataset.name);
      });
    });

    const params = new URLSearchParams(window.location.search);
    const requestedCategory = params.get('category');

    if (requestedCategory) {
      await loadCategoryVideos(requestedCategory, false);
    } else if (categories.length > 0) {
      await loadCategoryVideos(categories[0].name, false);
    } else {
      VLMS.showAlert('categoryMessage', 'Category Not Found', 'error');
    }
  } catch (err) {
    VLMS.showAlert('categoryMessage', 'Unable to Load Category', 'error');
  }
});
