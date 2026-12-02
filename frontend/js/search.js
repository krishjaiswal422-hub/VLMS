document.addEventListener('DOMContentLoaded', async () => {
  const user = await VLMS.initProtectedPage({ activeNav: 'search' });
  if (!user) return;

  const SAFE_SEARCH_REGEX = /^[a-zA-Z0-9\s\-_':.,&()/+?!]+$/;
  const searchForm = document.getElementById('searchForm');
  const keywordInput = document.getElementById('searchKeyword');
  const genreSelect = document.getElementById('filterGenre');
  const languageSelect = document.getElementById('filterLanguage');
  const directorSelect = document.getElementById('filterDirector');
  const yearInput = document.getElementById('filterYear');
  const submitBtn = document.getElementById('searchSubmitBtn');
  const resetBtn = document.getElementById('resetSearchBtn');
  const loadingEl = document.getElementById('searchLoading');
  const metaBar = document.getElementById('searchMetaBar');
  const resultCountEl = document.getElementById('searchResultCount');
  const resultsGrid = document.getElementById('searchResults');

  // Populate filter dropdowns from SQLite
  try {
    const filters = await VLMS.apiFetch('/api/videos/filters');
    for (const g of filters.genres || []) {
      const opt = document.createElement('option');
      opt.value = g;
      opt.textContent = g;
      genreSelect.appendChild(opt);
    }
    for (const lang of filters.languages || []) {
      const opt = document.createElement('option');
      opt.value = lang;
      opt.textContent = lang;
      languageSelect.appendChild(opt);
    }
    for (const dir of filters.directors || []) {
      const opt = document.createElement('option');
      opt.value = dir;
      opt.textContent = dir;
      directorSelect.appendChild(opt);
    }
  } catch (err) {
    // Continue even if filter dropdowns fail to pre-populate
  }

  function validateClientSearch(q, genre, language, director, year) {
    if (!q && !genre && !language && !director && !year) {
      return false;
    }
    if (q && !SAFE_SEARCH_REGEX.test(q)) {
      return false;
    }
    if (year && !/^\d{4}$/.test(year)) {
      return false;
    }
    return true;
  }

  function hideResultCount() {
    metaBar.classList.add('hidden');
    resultCountEl.textContent = '';
  }

  function showResultCount(count) {
    resultCountEl.textContent = `Results: ${count} video(s)`;
    metaBar.classList.remove('hidden');
  }

  async function executeSearch() {
    const q = keywordInput.value.trim();
    const genre = genreSelect.value.trim();
    const language = languageSelect.value.trim();
    const director = directorSelect.value.trim();
    const year = yearInput.value.trim();

    if (!validateClientSearch(q, genre, language, director, year)) {
      resultsGrid.innerHTML = '';
      hideResultCount();
      VLMS.showAlert('searchMessage', 'Invalid Search', 'error');
      return;
    }

    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (genre) params.set('genre', genre);
    if (language) params.set('language', language);
    if (director) params.set('director', director);
    if (year) params.set('year', year);

    VLMS.showAlert('searchMessage', '', 'error');
    hideResultCount();
    loadingEl.classList.remove('hidden');
    submitBtn.disabled = true;

    try {
      const data = await VLMS.apiFetch(`/api/videos/search?${params.toString()}`);
      if (!data.videos || data.videos.length === 0) {
        resultsGrid.innerHTML = '';
        showResultCount(0);
        VLMS.showAlert('searchMessage', data.message || 'No Video Found', 'error');
        return;
      }

      showResultCount(data.videos.length);
      VLMS.showAlert('searchMessage', `Found ${data.videos.length} matching video(s).`, 'success');
      resultsGrid.innerHTML = data.videos.map((v) => VLMS.renderVideoCard(v)).join('');
    } catch (err) {
      resultsGrid.innerHTML = '';
      hideResultCount();
      VLMS.showAlert('searchMessage', err.message || 'Invalid Search', 'error');
    } finally {
      loadingEl.classList.add('hidden');
      submitBtn.disabled = false;
    }
  }

  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    executeSearch();
  });

  resetBtn.addEventListener('click', () => {
    keywordInput.value = '';
    genreSelect.value = '';
    languageSelect.value = '';
    directorSelect.value = '';
    yearInput.value = '';
    resultsGrid.innerHTML = '';
    hideResultCount();
    loadingEl.classList.add('hidden');
    VLMS.showAlert('searchMessage', '', 'error');
  });
});
