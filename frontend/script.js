const serviceSelect = document.getElementById('service');
const dateInput = document.getElementById('date');
const timesContainer = document.getElementById('times');
const bookingForm = document.getElementById('booking-form');
const feedback = document.getElementById('feedback');
let availableTimes = [];
let selectedTime = '';
let negocio = null;

async function loadUser() {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = '/login';
    return;
  }

  try {
    const response = await fetch('/api/user', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    user = await response.json();
    customizeUI();
  } catch (error) {
    console.error('Error cargando usuario:', error);
    localStorage.removeItem('token');
    window.location.href = '/login';
  }
}

function customizeUI() {
  if (user) {
    document.getElementById('page-title').textContent = `Agendador de Citas - ${user.nombre}`;
    document.getElementById('hero-title').textContent = `Agenda tu cita con ${user.nombre}`;
    document.getElementById('hero-description').textContent = 'Elige servicio, fecha y hora disponible. Recibirás un correo con el calendario integrado.';
    // Aplicar color si existe
    if (user.color) {
      document.documentElement.style.setProperty('--primary-color', user.color);
    }
  }
}

function formatDateInput() {
  const today = new Date();
  const isoDate = today.toISOString().split('T')[0];
  dateInput.value = isoDate;
  dateInput.min = isoDate;
}

async function loadServices() {
  const token = localStorage.getItem('token');
  try {
    const response = await fetch('/api/services', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const services = await response.json();
    serviceSelect.innerHTML = '<option value="">Selecciona un servicio</option>';
    services.forEach((service) => {
      const option = document.createElement('option');
      option.value = service.id;
      option.textContent = `${service.nombre} — ${service.duracion} min`;
      serviceSelect.appendChild(option);
    });
    updateAvailability();
  } catch (error) {
    showFeedback('No se pudieron cargar los servicios. Intenta de nuevo.', true);
  }
}

async function updateAvailability() {
  const serviceId = serviceSelect.value;
  const date = dateInput.value;
  timesContainer.innerHTML = 'Cargando horarios disponibles...';
  selectedTime = '';

  if (!serviceId || !date) {
    timesContainer.textContent = 'Selecciona servicio y fecha para ver horarios.';
    return;
  }

  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/appointments/availability?serviceId=${serviceId}&date=${date}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (!response.ok) {
      timesContainer.textContent = data.message || 'Error al cargar horarios.';
      return;
    }

    availableTimes = data.slots || [];
    if (availableTimes.length === 0) {
      timesContainer.textContent = 'No hay horarios disponibles para esta fecha.';
      return;
    }

    renderTimeButtons();
  } catch (error) {
    timesContainer.textContent = 'Error de red al cargar horarios.';
  }
}

function renderTimeButtons() {
  timesContainer.innerHTML = '';
  availableTimes.forEach((time) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = time;
    button.className = 'time-button';
    button.addEventListener('click', () => selectTime(time, button));
    timesContainer.appendChild(button);
  });
}

function selectTime(time, button) {
  selectedTime = time;
  document.querySelectorAll('.time-button').forEach((btn) => btn.classList.remove('active'));
  button.classList.add('active');
}

function showFeedback(message, error = false) {
  feedback.textContent = message;
  feedback.style.color = error ? '#fb7185' : '#86efac';
}

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!selectedTime) {
    showFeedback('Por favor, selecciona una hora disponible.', true);
    return;
  }

  const payload = {
    cliente_nombre: document.getElementById('name').value.trim(),
    cliente_email: document.getElementById('email').value.trim(),
    servicio_id: serviceSelect.value,
    fecha: dateInput.value,
    hora: selectedTime
  };

  try {
    const token = localStorage.getItem('token');
    const response = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) {
      showFeedback(result.message || 'No se pudo reservar. Intenta nuevamente.', true);
      return;
    }

    showFeedback('Tu cita fue reservada. Revisa tu correo para agregarla al calendario.');
    bookingForm.reset();
    formatDateInput();
    timesContainer.textContent = 'Selecciona servicio y fecha para ver horarios.';
    availableTimes = [];
    selectedTime = '';
  } catch (error) {
    showFeedback('Error de conexión al enviar la reserva.', true);
  }
});

serviceSelect.addEventListener('change', updateAvailability);
dateInput.addEventListener('change', updateAvailability);

formatDateInput();
loadUser();
loadServices();
