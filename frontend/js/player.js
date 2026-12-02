document.addEventListener('DOMContentLoaded', async () => {
  const user = await VLMS.initProtectedPage({ activeNav: '' });
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  const videoId = params.get('id');
  const playerSection = document.getElementById('playerSection');
  const videoEl = document.getElementById('videoPlayer');
  const backBtn = document.getElementById('backToDetailsBtn');

  if (!videoId) {
    VLMS.showAlert('playerMessage', 'Video File Not Found', 'error');
    return;
  }

  backBtn.href = `/video-details.html?id=${encodeURIComponent(videoId)}`;

  try {
    // Server-side existence & format validation (SRS 3.2.5)
    const info = await VLMS.apiFetch(`/api/videos/${encodeURIComponent(videoId)}/stream-info`);
    const v = info.video;

    document.getElementById('playerTitle').textContent = v.title;
    document.getElementById('playerMeta').textContent = `${v.category_name} | ${v.genre} | ${v.language} | ${v.release_year} | Duration: ${v.duration}`;
    document.getElementById('playerDescription').textContent = v.description;

    // Client-side codec support check
    if (info.mimeType && videoEl.canPlayType && videoEl.canPlayType(info.mimeType) === '') {
      VLMS.showAlert('playerMessage', 'Unsupported Video Format', 'error');
      return;
    }

    // HTML5 <video> element error event detection (SRS 3.2.5)
    videoEl.addEventListener('error', () => {
      const errCode = videoEl.error ? videoEl.error.code : 0;
      if (errCode === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED && info.mimeType && !videoEl.canPlayType(info.mimeType)) {
        VLMS.showAlert('playerMessage', 'Unsupported Video Format', 'error');
      } else {
        VLMS.showAlert('playerMessage', 'Video Playback Failed', 'error');
      }
      playerSection.classList.add('hidden');
    });

    videoEl.src = info.streamUrl;
    playerSection.classList.remove('hidden');
  } catch (err) {
    if (err.status === 404) {
      VLMS.showAlert('playerMessage', err.message || 'Video File Not Found', 'error');
    } else if (err.status === 415) {
      VLMS.showAlert('playerMessage', err.message || 'Unsupported Video Format', 'error');
    } else {
      VLMS.showAlert('playerMessage', err.message || 'Video Playback Failed', 'error');
    }
  }
});
