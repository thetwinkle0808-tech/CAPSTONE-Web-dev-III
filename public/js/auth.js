if (localStorage.getItem('finpulse_token')) {
  window.location.href = '/dashboard.html';
}

function switchTab(tab) {
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');
  const tabLogin = document.getElementById('tab-login');
  const tabReg = document.getElementById('tab-register');
  document.getElementById('auth-alert').style.display = 'none';

  if (tab === 'login') {
    loginForm.style.display = 'block';
    regForm.style.display = 'none';
    tabLogin.classList.add('active');
    tabReg.classList.remove('active');
  } else {
    loginForm.style.display = 'none';
    regForm.style.display = 'block';
    tabReg.classList.add('active');
    tabLogin.classList.remove('active');
  }
}

function showAlert(msg, isError = true) {
  const alertBox = document.getElementById('auth-alert');
  alertBox.style.display = 'block';
  alertBox.style.background = isError ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)';
  alertBox.style.color = isError ? '#fca5a5' : '#6ee7b7';
  alertBox.textContent = msg;
}

// Login Handler
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) return showAlert(data.message || 'Login failed');

    localStorage.setItem('finpulse_token', data.token);
    window.location.href = '/dashboard.html';
  } catch (err) {
    showAlert('Unable to connect to server.');
  }
});

// Register Handler
document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  const monthlyBudget = document.getElementById('reg-budget').value;

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, monthlyBudget })
    });
    const data = await res.json();
    if (!res.ok) return showAlert(data.message || 'Registration failed');

    localStorage.setItem('finpulse_token', data.token);
    window.location.href = '/dashboard.html';
  } catch (err) {
    showAlert('Unable to connect to server.');
  }
});