document.addEventListener('DOMContentLoaded', async () => {
  const user = await VLMS.initProtectedPage({ activeNav: 'dashboard' });
  if (!user) return;

  const welcomeText = document.getElementById('welcomeText');
  welcomeText.textContent = `Welcome, ${user.name} (${user.role}). Click any video thumbnail to play or select View Details.`;

  const grid = document.getElementById('dashboardVideos');
  try {
    const data = await VLMS.apiFetch('/api/videos/dashboard');
    if (!data.videos || data.videos.length === 0) {
      VLMS.showAlert('dashboardMessage', 'No Videos Available', 'error');
      grid.innerHTML = '';
      return;
    }
    grid.innerHTML = data.videos.map((v) => VLMS.renderVideoCard(v)).join('');
  } catch (err) {
    VLMS.showAlert('dashboardMessage', err.message || 'Unable to Retrieve Video Records', 'error');
  }
});
