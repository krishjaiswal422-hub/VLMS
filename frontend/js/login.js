document.addEventListener('DOMContentLoaded', async () => {
  // Redirect to dashboard if already authenticated
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (res.ok) {
      window.location.href = '/dashboard.html';
      return;
    }
  } catch (e) {
    // Stay on login page
  }

  const form = document.getElementById('loginForm');
  const userIdInput = document.getElementById('userId');
  const passwordInput = document.getElementById('password');
  const loginBtn = document.getElementById('loginBtn');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const user_id = userIdInput.value.trim();
    const password = passwordInput.value;

    if (!user_id || !password) {
      VLMS.showAlert('loginMessage', 'Invalid User ID or Password', 'error');
      return;
    }

    loginBtn.disabled = true;
    VLMS.showAlert('loginMessage', '', 'info');

    try {
      const data = await VLMS.apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ user_id, password })
      });

      // SRS 3.2.1: display "Login Successful" then display the Main Menu
      VLMS.showAlert('loginMessage', data.message || 'Login Successful', 'success');
      setTimeout(() => {
        window.location.href = '/dashboard.html';
      }, 600);
    } catch (err) {
      VLMS.showAlert('loginMessage', err.message || 'Invalid User ID or Password', 'error');
      loginBtn.disabled = false;
    }
  });
});
