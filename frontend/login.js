const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const showRegister = document.getElementById('show-register');
const showLogin = document.getElementById('show-login');
const loginCard = document.querySelector('.card');
const registerCard = document.getElementById('register-card');
const loginFeedback = document.getElementById('login-feedback');
const registerFeedback = document.getElementById('register-feedback');

showRegister.addEventListener('click', (e) => {
  e.preventDefault();
  loginCard.style.display = 'none';
  registerCard.style.display = 'block';
});

showLogin.addEventListener('click', (e) => {
  e.preventDefault();
  registerCard.style.display = 'none';
  loginCard.style.display = 'block';
});

function showFeedback(element, message, error = false) {
  element.textContent = message;
  element.style.color = error ? '#fb7185' : '#86efac';
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const result = await response.json();
    if (!response.ok) {
      showFeedback(loginFeedback, result.message || 'Error al iniciar sesión.', true);
      return;
    }
    localStorage.setItem('token', result.token);
    window.location.href = '/admin.html';
  } catch (error) {
    showFeedback(loginFeedback, 'Error de conexión.', true);
  }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const nombre = document.getElementById('reg-nombre').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;

  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, email, password })
    });
    const result = await response.json();
    if (!response.ok) {
      showFeedback(registerFeedback, result.message || 'Error al registrarse.', true);
      return;
    }
    localStorage.setItem('token', result.token);
    window.location.href = '/admin.html';
  } catch (error) {
    showFeedback(registerFeedback, 'Error de conexión.', true);
  }
});