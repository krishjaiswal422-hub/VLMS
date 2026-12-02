document.addEventListener('DOMContentLoaded', async () => {
  const user = await VLMS.initProtectedPage({ activeNav: 'admin', adminOnly: true });
  if (!user) return;

  const DURATION_REGEX = /^(\d{1,2}:)?[0-5]?\d:[0-5]\d$/;
  const MIN_YEAR = 1888;
  const MAX_YEAR = new Date().getFullYear() + 5;

  let categoriesCache = [];
  let videosCache = [];

  // Category DOM refs
  const categoryForm = document.getElementById('categoryForm');
  const editingCategoryId = document.getElementById('editingCategoryId');
  const categoryNameInput = document.getElementById('categoryNameInput');
  const saveCategoryBtn = document.getElementById('saveCategoryBtn');
  const cancelCategoryEditBtn = document.getElementById('cancelCategoryEditBtn');
  const categoriesTableBody = document.getElementById('categoriesTableBody');

  // Video Form DOM refs
  const videoForm = document.getElementById('videoForm');
  const videoFormHeading = document.getElementById('videoFormHeading');
  const editingVideoId = document.getElementById('editingVideoId');
  const videoTitle = document.getElementById('videoTitle');
  const videoCategory = document.getElementById('videoCategory');
  const videoGenre = document.getElementById('videoGenre');
  const videoLanguage = document.getElementById('videoLanguage');
  const videoDirector = document.getElementById('videoDirector');
  const videoYear = document.getElementById('videoYear');
  const videoDuration = document.getElementById('videoDuration');
  const videoFileInput = document.getElementById('videoFileInput');
  const thumbnailFileInput = document.getElementById('thumbnailFileInput');
  const videoThumbnail = document.getElementById('videoThumbnail');
  const videoFilePath = document.getElementById('videoFilePath');
  const videoDescription = document.getElementById('videoDescription');
  const saveVideoBtn = document.getElementById('saveVideoBtn');
  const deleteEditingVideoBtn = document.getElementById('deleteEditingVideoBtn');
  const cancelVideoEditBtn = document.getElementById('cancelVideoEditBtn');

  // Videos Table DOM refs
  const videosTableBody = document.getElementById('videosTableBody');
  const videoCountBadge = document.getElementById('videoCountBadge');

  async function loadCategories() {
    try {
      const data = await VLMS.apiFetch('/api/categories');
      categoriesCache = data.categories || [];
      renderCategoriesTable();
      populateCategoryDropdown();
    } catch (err) {
      VLMS.showAlert('categoryAdminMessage', err.message || 'Unable to Load Category', 'error');
    }
  }

  function populateCategoryDropdown() {
    const previousValue = videoCategory.value;
    videoCategory.innerHTML = '<option value="">Select Category</option>';
    for (const cat of categoriesCache) {
      const opt = document.createElement('option');
      opt.value = cat.category_id;
      opt.textContent = cat.name;
      videoCategory.appendChild(opt);
    }
    if (previousValue) {
      videoCategory.value = previousValue;
    }
  }

  function renderCategoriesTable() {
    if (categoriesCache.length === 0) {
      categoriesTableBody.innerHTML = '<tr><td colspan="4">No categories available.</td></tr>';
      return;
    }

    categoriesTableBody.innerHTML = categoriesCache
      .map(
        (cat) => `
      <tr>
        <td>${cat.category_id}</td>
        <td><strong>${VLMS.escapeHtml(cat.name)}</strong></td>
        <td>${cat.video_count}</td>
        <td class="actions-cell">
          <button type="button" class="btn btn-secondary btn-sm edit-cat-btn" data-id="${cat.category_id}" data-name="${VLMS.escapeHtml(cat.name)}">Rename</button>
          <button type="button" class="btn btn-danger btn-sm delete-cat-btn" data-id="${cat.category_id}" data-name="${VLMS.escapeHtml(cat.name)}" data-count="${cat.video_count}">Delete</button>
        </td>
      </tr>
    `
      )
      .join('');

    categoriesTableBody.querySelectorAll('.edit-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        editingCategoryId.value = btn.dataset.id;
        categoryNameInput.value = btn.dataset.name;
        saveCategoryBtn.textContent = 'Update Category';
        cancelCategoryEditBtn.classList.remove('hidden');
        categoryNameInput.focus();
      });
    });

    categoriesTableBody.querySelectorAll('.delete-cat-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const name = btn.dataset.name;
        const count = Number(btn.dataset.count || 0);
        const promptMsg =
          count > 0
            ? `Delete category "${name}"? All ${count} video(s) in this category will also be deleted automatically.`
            : `Delete category "${name}"?`;
        if (!window.confirm(promptMsg)) return;

        VLMS.showAlert('categoryAdminMessage', '', 'info');
        try {
          const res = await VLMS.apiFetch(`/api/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
          VLMS.showAlert('categoryAdminMessage', res.message || 'Category deleted.', 'success');
          if (editingVideoId.value && videoCategory.value === String(id)) {
            resetVideoForm();
          }
          await loadCategories();
          await loadVideos();
        } catch (err) {
          VLMS.showAlert('categoryAdminMessage', err.message || 'Unable to delete category.', 'error');
        }
      });
    });
  }

  function resetCategoryForm() {
    editingCategoryId.value = '';
    categoryNameInput.value = '';
    saveCategoryBtn.textContent = 'Add Category';
    cancelCategoryEditBtn.classList.add('hidden');
  }

  cancelCategoryEditBtn.addEventListener('click', resetCategoryForm);

  categoryForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = categoryNameInput.value.trim();
    if (!name || name.length < 2) {
      VLMS.showAlert('categoryAdminMessage', 'Category name must be at least 2 characters.', 'error');
      return;
    }

    const editId = editingCategoryId.value;
    VLMS.showAlert('categoryAdminMessage', '', 'info');

    try {
      if (editId) {
        const res = await VLMS.apiFetch(`/api/categories/${encodeURIComponent(editId)}`, {
          method: 'PUT',
          body: JSON.stringify({ name })
        });
        VLMS.showAlert('categoryAdminMessage', res.message || 'Category updated.', 'success');
      } else {
        const res = await VLMS.apiFetch('/api/categories', {
          method: 'POST',
          body: JSON.stringify({ name })
        });
        VLMS.showAlert('categoryAdminMessage', res.message || 'Category added.', 'success');
      }
      resetCategoryForm();
      await loadCategories();
      await loadVideos();
    } catch (err) {
      VLMS.showAlert('categoryAdminMessage', err.message || 'Failed to save category.', 'error');
    }
  });

  async function loadVideos() {
    VLMS.showAlert('videoListMessage', '', 'info');
    try {
      const data = await VLMS.apiFetch('/api/admin/videos');
      videosCache = data.videos || [];
      videoCountBadge.textContent = `${videosCache.length} Video(s)`;

      if (videosCache.length === 0) {
        videosTableBody.innerHTML = '';
        VLMS.showAlert('videoListMessage', data.message || 'No Videos Available', 'error');
        return;
      }

      renderVideosTable();
    } catch (err) {
      videosTableBody.innerHTML = '';
      VLMS.showAlert('videoListMessage', err.message || 'Unable to Retrieve Video Records', 'error');
    }
  }

  function renderVideosTable() {
    videosTableBody.innerHTML = videosCache
      .map(
        (v) => `
      <tr>
        <td>${v.video_id}</td>
        <td>
          <strong>${VLMS.escapeHtml(v.title)}</strong><br />
          <small style="color:var(--text-muted);"><code>${VLMS.escapeHtml(v.file_path)}</code></small>
        </td>
        <td>${VLMS.escapeHtml(v.category_name)}</td>
        <td>${VLMS.escapeHtml(v.genre)}</td>
        <td>${VLMS.escapeHtml(v.language)}</td>
        <td>${VLMS.escapeHtml(v.director)}</td>
        <td>${VLMS.escapeHtml(v.release_year)}</td>
        <td>${VLMS.escapeHtml(v.duration)}</td>
        <td class="actions-cell">
          <a class="btn btn-secondary btn-sm" href="/video-details.html?id=${v.video_id}">View</a>
          <button type="button" class="btn btn-primary btn-sm edit-video-btn" data-id="${v.video_id}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm delete-video-btn" data-id="${v.video_id}" data-title="${VLMS.escapeHtml(v.title)}">Delete</button>
        </td>
      </tr>
    `
      )
      .join('');

    videosTableBody.querySelectorAll('.edit-video-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const video = videosCache.find((item) => item.video_id === id);
        if (!video) return;

        editingVideoId.value = video.video_id;
        videoTitle.value = video.title;
        videoCategory.value = String(video.category_id);
        videoGenre.value = video.genre;
        videoLanguage.value = video.language;
        videoDirector.value = video.director;
        videoYear.value = String(video.release_year);
        videoDuration.value = video.duration;
        videoThumbnail.value = video.thumbnail;
        videoFilePath.value = video.file_path;
        videoDescription.value = video.description;

        videoFormHeading.textContent = `Update Video #${video.video_id}`;
        saveVideoBtn.textContent = 'Update Video';
        deleteEditingVideoBtn.classList.remove('hidden');
        cancelVideoEditBtn.classList.remove('hidden');
        VLMS.showAlert('videoFormMessage', '', 'info');
        videoForm.scrollIntoView({ behavior: 'smooth' });
      });
    });

    videosTableBody.querySelectorAll('.delete-video-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const title = btn.dataset.title;
        if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;

        try {
          const res = await VLMS.apiFetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
            method: 'DELETE'
          });
          VLMS.showAlert('videoListMessage', res.message || 'Video record deleted.', 'success');
          if (editingVideoId.value === String(id)) {
            resetVideoForm();
          }
          await loadCategories();
          await loadVideos();
        } catch (err) {
          VLMS.showAlert('videoListMessage', err.message || 'Unable to Retrieve Video Records', 'error');
        }
      });
    });
  }

  function resetVideoForm() {
    editingVideoId.value = '';
    videoForm.reset();
    videoFileInput.value = '';
    thumbnailFileInput.value = '';
    videoThumbnail.value = '/uploads/thumbnails/default.svg';
    videoFormHeading.textContent = 'Add New Video';
    saveVideoBtn.textContent = 'Add Video';
    deleteEditingVideoBtn.classList.add('hidden');
    cancelVideoEditBtn.classList.add('hidden');
  }

  deleteEditingVideoBtn.addEventListener('click', async () => {
    const id = editingVideoId.value;
    if (!id) return;
    const title = videoTitle.value.trim() || `#${id}`;
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;

    try {
      const res = await VLMS.apiFetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      VLMS.showAlert('videoFormMessage', res.message || 'Video record deleted.', 'success');
      resetVideoForm();
      await loadCategories();
      await loadVideos();
    } catch (err) {
      VLMS.showAlert('videoFormMessage', err.message || 'Unable to Retrieve Video Records', 'error');
    }
  });

  cancelVideoEditBtn.addEventListener('click', () => {
    resetVideoForm();
    VLMS.showAlert('videoFormMessage', '', 'info');
  });

  function validateClientVideoPayload(payload) {
    const errors = [];
    if (!payload.title) errors.push('Title is required.');
    if (!payload.description) errors.push('Description is required.');
    if (!payload.category_id) errors.push('A valid Category is required.');
    if (!payload.genre) errors.push('Genre is required.');
    if (!payload.language) errors.push('Language is required.');
    if (!payload.director) errors.push('Director is required.');

    if (!payload.release_year) {
      errors.push('Release Year is required.');
    } else if (!/^\d{4}$/.test(payload.release_year) || Number(payload.release_year) < MIN_YEAR || Number(payload.release_year) > MAX_YEAR) {
      errors.push(`Release Year must be a valid 4-digit number between ${MIN_YEAR} and ${MAX_YEAR}.`);
    }

    if (!payload.duration) {
      errors.push('Duration is required.');
    } else if (!DURATION_REGEX.test(payload.duration)) {
      errors.push('Duration must be in MM:SS or HH:MM:SS format.');
    }

    return errors;
  }

  videoForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const payload = {
      title: videoTitle.value.trim(),
      category_id: videoCategory.value ? Number(videoCategory.value) : 0,
      genre: videoGenre.value.trim(),
      language: videoLanguage.value.trim(),
      director: videoDirector.value.trim(),
      release_year: videoYear.value.trim(),
      duration: videoDuration.value.trim(),
      thumbnail: videoThumbnail.value.trim() || '/uploads/thumbnails/default.svg',
      file_path: videoFilePath.value.trim(),
      description: videoDescription.value.trim()
    };

    const validationErrors = validateClientVideoPayload(payload);
    if (validationErrors.length > 0) {
      VLMS.showAlert('videoFormMessage', validationErrors.join(' '), 'error');
      return;
    }

    const formData = new FormData();
    Object.entries(payload).forEach(([key, val]) => {
      formData.append(key, String(val));
    });
    if (videoFileInput.files && videoFileInput.files[0]) {
      formData.append('videoFile', videoFileInput.files[0]);
    }
    if (thumbnailFileInput.files && thumbnailFileInput.files[0]) {
      formData.append('thumbnailFile', thumbnailFileInput.files[0]);
    }

    const editId = editingVideoId.value;
    const prevBtnText = saveVideoBtn.textContent;
    saveVideoBtn.disabled = true;
    saveVideoBtn.textContent = 'Saving...';
    VLMS.showAlert('videoFormMessage', '', 'info');

    try {
      if (editId) {
        const res = await VLMS.apiFetch(`/api/admin/videos/${encodeURIComponent(editId)}`, {
          method: 'PUT',
          body: formData
        });
        VLMS.showAlert('videoFormMessage', res.message || 'Video updated successfully.', 'success');
      } else {
        const res = await VLMS.apiFetch('/api/admin/videos', {
          method: 'POST',
          body: formData
        });
        VLMS.showAlert('videoFormMessage', res.message || 'Video added successfully.', 'success');
      }

      resetVideoForm();
      await loadCategories();
      await loadVideos();
    } catch (err) {
      VLMS.showAlert('videoFormMessage', err.message || 'Validation failed.', 'error');
    } finally {
      saveVideoBtn.disabled = false;
      if (!editingVideoId.value) {
        saveVideoBtn.textContent = 'Add Video';
      } else {
        saveVideoBtn.textContent = prevBtnText;
      }
    }
  });

  await loadCategories();
  await loadVideos();
});
