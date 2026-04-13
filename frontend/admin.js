const adminDate = document.getElementById('admin-date');
const appointmentsList = document.getElementById('appointments-list');
const serviceList = document.getElementById('service-list');
const serviceForm = document.getElementById('service-form');
const adminFeedback = document.getElementById('admin-feedback');
const scheduleList = document.getElementById('schedule-list');
const scheduleForm = document.getElementById('schedule-form');
const dayCheckboxes = document.querySelectorAll('.day-checkbox-input');
const noLaborCheckbox = document.getElementById('no-labor-checkbox');

// Franja 1
const scheduleStartHour1 = document.getElementById('schedule-start-hour-1');
const scheduleStartMin1 = document.getElementById('schedule-start-min-1');
const scheduleStartAmpm1 = document.getElementById('schedule-start-ampm-1');
const scheduleEndHour1 = document.getElementById('schedule-end-hour-1');
const scheduleEndMin1 = document.getElementById('schedule-end-min-1');
const scheduleEndAmpm1 = document.getElementById('schedule-end-ampm-1');

// Franja 2
const scheduleStartHour2 = document.getElementById('schedule-start-hour-2');
const scheduleStartMin2 = document.getElementById('schedule-start-min-2');
const scheduleStartAmpm2 = document.getElementById('schedule-start-ampm-2');
const scheduleEndHour2 = document.getElementById('schedule-end-hour-2');
const scheduleEndMin2 = document.getElementById('schedule-end-min-2');
const scheduleEndAmpm2 = document.getElementById('schedule-end-ampm-2');

const scheduleFeedback = document.getElementById('schedule-feedback');
const logoutBtn = document.getElementById('logout-btn');
const bookingLinkInput = document.getElementById('booking-link');
const copyLinkBtn = document.getElementById('copy-link-btn');
const cancelScheduleEditBtn = document.getElementById('cancel-schedule-edit');
const scheduleSaveButton = document.getElementById('schedule-save-button');

let currentUser = null;
let editingScheduleId = null;

// Funciones auxiliares para conversión de horarios
function convertTo24h(hour, min, ampm) {
  let h = parseInt(hour);
  if (ampm === 'PM' && h !== 12) {
    h = h + 12;
  } else if (ampm === 'AM' && h === 12) {
    h = 0;
  }
  return `${String(h).padStart(2, '0')}:${min}`;
}

function convertTo12h(time24h) {
  const [h, m] = time24h.split(':');
  let hour = parseInt(h);
  const isAm = hour < 12;
  let display = hour;
  
  if (hour === 0) {
    display = 12;
  } else if (hour > 12) {
    display = hour - 12;
  }
  
  return {
    hour: display.toString(),
    min: m,
    ampm: isAm ? 'AM' : 'PM'
  };
}

function setToday() {
  const today = new Date().toISOString().split('T')[0];
  adminDate.value = today;
  adminDate.min = today;
}

async function loadUserInfo() {
  const token = localStorage.getItem('token') || 'test-token';
  
  try {
    const response = await fetch('/api/user', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    currentUser = await response.json();
    console.log('User loaded:', currentUser);
    
    // Generar y mostrar el link público
    const bookingUrl = `${window.location.origin}/booking/${currentUser.slug || 'test-slug'}`;
    bookingLinkInput.value = bookingUrl;
    console.log('Booking URL set:', bookingUrl);
    
  } catch (error) {
    console.error('Error cargando info del usuario:', error);
    localStorage.removeItem('token');
    window.location.href = '/login';
  }
}

async function loadAppointments() {
  const date = adminDate.value;
  const token = localStorage.getItem('token');
  appointmentsList.innerHTML = '<p>Cargando citas...</p>';
  try {
    const response = await fetch(`/api/appointments?date=${date}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const appointments = await response.json();
    if (appointments.length === 0) {
      appointmentsList.innerHTML = '<p>No hay citas para esta fecha.</p>';
      return;
    }
    appointmentsList.innerHTML = '';
    appointments.forEach((appointment) => {
      const card = document.createElement('div');
      card.className = 'appointment-card';
      card.innerHTML = `
        <strong>${appointment.servicio.nombre}</strong>
        <p>${appointment.fecha} · ${appointment.hora}</p>
        <p>${appointment.cliente_nombre} · ${appointment.cliente_email}</p>
        <p>Estado: ${appointment.estado}</p>
        ${appointment.estado !== 'cancelada' ? `<button type="button" class="cancel-button" data-id="${appointment.id}">Cancelar cita</button>` : ''}
      `;
      appointmentsList.appendChild(card);
    });
    document.querySelectorAll('#appointments-list .cancel-button').forEach((button) => {
      button.addEventListener('click', () => cancelAppointment(button.dataset.id));
    });
  } catch (error) {
    appointmentsList.innerHTML = '<p>No se pudo cargar la lista de citas.</p>';
  }
}

async function loadServices() {
  const token = localStorage.getItem('token');
  serviceList.innerHTML = '<p>Cargando servicios...</p>';
  try {
    const response = await fetch('/api/services', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const services = await response.json();
    if (services.length === 0) {
      serviceList.innerHTML = '<p>No hay servicios definidos.</p>';
      return;
    }
    serviceList.innerHTML = '';
    services.forEach((service) => {
      const card = document.createElement('div');
      card.className = 'service-card';
      card.innerHTML = `
        <strong>${service.nombre}</strong>
        <p>${service.descripcion || 'Sin descripción'}</p>
        <p>Duración: ${service.duracion} min</p>
        <button type="button" data-id="${service.id}" class="edit-service">Editar</button>
        <button type="button" data-id="${service.id}" class="delete-service">Eliminar</button>
      `;
      serviceList.appendChild(card);
    });
    attachServiceActions();
  } catch (error) {
    serviceList.innerHTML = '<p>Error al cargar los servicios.</p>';
  }
}

function attachServiceActions() {
  document.querySelectorAll('.delete-service').forEach((button) => {
    button.addEventListener('click', async () => {
      const serviceId = button.dataset.id;
      if (!confirm('¿Eliminar este servicio?')) return;
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/services/${serviceId}`, { 
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();
        if (!response.ok) {
          showAdminFeedback(result.message || 'No se pudo eliminar.', true);
        } else {
          showAdminFeedback(result.message);
          loadServices();
        }
      } catch (error) {
        showAdminFeedback('Error de red al eliminar servicio.', true);
      }
    });
  });
}

async function loadSchedules() {
  const token = localStorage.getItem('token');
  scheduleList.innerHTML = '<p>Cargando horarios...</p>';
  try {
    const response = await fetch('/api/horarios', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const horarios = await response.json();
    if (horarios.length === 0) {
      scheduleList.innerHTML = '<p>No hay horarios definidos.</p>';
      return;
    }

    scheduleList.innerHTML = '';
    horarios.forEach((horario) => {
      const item = document.createElement('div');
      item.className = 'schedule-card';
      
      let fanjasHtml = '';
      
      if (horario.franjas_json) {
        try {
          const data = JSON.parse(horario.franjas_json);
          
          if (data.estado === 'no_laboro') {
            fanjasHtml = '<span style="color: #fb7185;">No labora estos días</span>';
          } else if (data.franjas && data.franjas.length > 0) {
            fanjasHtml = data.franjas
              .map(f => `<strong>${f.inicio} - ${f.fin}</strong>`)
              .join('<br/>');
          }
        } catch (e) {
          fanjasHtml = `<strong>${horario.hora_inicio} - ${horario.hora_fin}</strong>`;
        }
      } else {
        fanjasHtml = `<strong>${horario.hora_inicio} - ${horario.hora_fin}</strong>`;
      }
      
      item.innerHTML = `
        <div class="schedule-meta">
          ${fanjasHtml}
          <span>Días: ${horario.dias.split(',').map((d) => ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][d]).join(', ')}</span>
        </div>
        <div class="schedule-actions">
          <button type="button" class="edit-button" data-id="${horario.id}">Editar</button>
          <button type="button" class="cancel-button" data-id="${horario.id}">Eliminar</button>
        </div>
      `;
      scheduleList.appendChild(item);
    });
    attachScheduleActions();
  } catch (error) {
    scheduleList.innerHTML = '<p>No se pudieron cargar los horarios.</p>';
  }
}

function attachScheduleActions() {
  document.querySelectorAll('#schedule-list .edit-button').forEach((button) => {
    button.addEventListener('click', async () => {
      const horarioId = button.dataset.id;
      const token = localStorage.getItem('token');
      try {
        const response = await fetch('/api/horarios', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const horarios = await response.json();
        const horario = horarios.find((item) => item.id === Number(horarioId));
        if (!horario) return;
        startScheduleEdit(horario);
      } catch (error) {
        showScheduleFeedback('Error al cargar el horario para editar.', true);
      }
    });
  });

  document.querySelectorAll('#schedule-list .cancel-button').forEach((button) => {
    button.addEventListener('click', async () => {
      const horarioId = button.dataset.id;
      if (!confirm('¿Eliminar este horario?')) return;
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/horarios/${horarioId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();
        if (!response.ok) {
          showScheduleFeedback(result.message || 'No se pudo eliminar.', true);
        } else {
          showScheduleFeedback(result.message);
          loadSchedules();
        }
      } catch (error) {
        showScheduleFeedback('Error de red al eliminar horario.', true);
      }
    });
  });
}

function startScheduleEdit(horario) {
  editingScheduleId = horario.id;
  
  // Actualizar días
  const diasArray = horario.dias.split(',').map(d => d.trim());
  dayCheckboxes.forEach((checkbox) => {
    checkbox.checked = diasArray.includes(checkbox.value);
  });
  
  // Cargar franjas desde JSON si existe
  if (horario.franjas_json) {
    try {
      const data = JSON.parse(horario.franjas_json);
      
      if (data.estado === 'no_laboro') {
        noLaborCheckbox.checked = true;
      } else {
        noLaborCheckbox.checked = false;
      }
      
      // Franja 1
      if (data.franjas && data.franjas[0]) {
        const f1 = data.franjas[0];
        const s1 = convertTo12h(f1.inicio);
        const e1 = convertTo12h(f1.fin);
        
        scheduleStartHour1.value = s1.hour;
        scheduleStartMin1.value = s1.min;
        scheduleStartAmpm1.value = s1.ampm;
        scheduleEndHour1.value = e1.hour;
        scheduleEndMin1.value = e1.min;
        scheduleEndAmpm1.value = e1.ampm;
      }
      
      // Franja 2
      if (data.franjas && data.franjas[1]) {
        const f2 = data.franjas[1];
        const s2 = convertTo12h(f2.inicio);
        const e2 = convertTo12h(f2.fin);
        
        scheduleStartHour2.value = s2.hour;
        scheduleStartMin2.value = s2.min;
        scheduleStartAmpm2.value = s2.ampm;
        scheduleEndHour2.value = e2.hour;
        scheduleEndMin2.value = e2.min;
        scheduleEndAmpm2.value = e2.ampm;
      }
    } catch (e) {
      console.error('Error parsing franjas_json:', e);
    }
  }
  
  scheduleSaveButton.textContent = 'Actualizar horario';
  cancelScheduleEditBtn.classList.remove('hidden');
  showScheduleFeedback('Editando horario. Ajusta los valores y guarda.', false);
}

function clearScheduleEdit() {
  editingScheduleId = null;
  
  // Limpiar días
  dayCheckboxes.forEach((checkbox) => {
    checkbox.checked = false;
  });
  
  // Limpiar checkbox "No laboro"
  noLaborCheckbox.checked = false;
  
  // Limpiar Franja 1
  scheduleStartHour1.value = '';
  scheduleStartMin1.value = '';
  scheduleStartAmpm1.value = '';
  scheduleEndHour1.value = '';
  scheduleEndMin1.value = '';
  scheduleEndAmpm1.value = '';
  
  // Limpiar Franja 2
  scheduleStartHour2.value = '';
  scheduleStartMin2.value = '';
  scheduleStartAmpm2.value = '';
  scheduleEndHour2.value = '';
  scheduleEndMin2.value = '';
  scheduleEndAmpm2.value = '';
  
  scheduleSaveButton.textContent = 'Guardar horario';
  cancelScheduleEditBtn.classList.add('hidden');
  showScheduleFeedback('', false);
}

cancelScheduleEditBtn.addEventListener('click', () => {
  clearScheduleEdit();
});

async function cancelAppointment(appointmentId) {
  if (!confirm('¿Deseas cancelar esta cita?')) return;
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/appointments/${appointmentId}/cancel`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const result = await response.json();
    if (!response.ok) {
      showAdminFeedback(result.message || 'No se pudo cancelar la cita.', true);
    } else {
      showAdminFeedback(result.message);
      loadAppointments();
    }
  } catch (error) {
    showAdminFeedback('Error de red al cancelar cita.', true);
  }
}

function showAdminFeedback(message, error = false) {
  adminFeedback.textContent = message;
  adminFeedback.style.color = error ? '#fb7185' : '#86efac';
}

function showScheduleFeedback(message, error = false) {
  scheduleFeedback.textContent = message;
  scheduleFeedback.style.color = error ? '#fb7185' : '#86efac';
}

serviceForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = document.getElementById('service-name').value.trim();
  const duration = Number(document.getElementById('service-duration').value);
  const description = document.getElementById('service-description').value.trim();

  if (!name || !duration) {
    showAdminFeedback('Nombre y duración son obligatorios.', true);
    return;
  }

  try {
    const token = localStorage.getItem('token');
    const response = await fetch('/api/services', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ nombre: name, duracion: duration, descripcion: description })
    });
    const result = await response.json();
    if (!response.ok) {
      showAdminFeedback(result.message || 'No se pudo crear el servicio.', true);
      return;
    }
    serviceForm.reset();
    showAdminFeedback('Servicio creado correctamente.');
    loadServices();
  } catch (error) {
    showAdminFeedback('Error de red al crear servicio.', true);
  }
});

scheduleForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  
  // Obtener días seleccionados
  const selectedDays = Array.from(dayCheckboxes)
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => checkbox.value);
  
  // Verificar si "No laboro"
  const noLabor = noLaborCheckbox.checked;
  
  // Validar
  if (selectedDays.length === 0) {
    showScheduleFeedback('Selecciona al menos un día.', true);
    return;
  }
  
  // Si no laboro, no necesita franjas
  if (noLabor) {
    // Guardar con estado "no_laboro"
    try {
      const token = localStorage.getItem('token');
      const franjas_json = JSON.stringify({
        estado: 'no_laboro',
        franjas: []
      });
      
      const body = JSON.stringify({
        hora_inicio: '00:00',
        hora_fin: '00:00',
        dias: selectedDays.join(','),
        franjas_json
      });
      
      const url = editingScheduleId ? `/api/horarios/${editingScheduleId}` : '/api/horarios';
      const method = editingScheduleId ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body
      });
      
      const result = await response.json();
      if (!response.ok) {
        showScheduleFeedback(result.message || 'No se pudo guardar el horario.', true);
        return;
      }
      
      const savedMessage = editingScheduleId ? 'Horario actualizado correctamente.' : 'Horario guardado correctamente.';
      clearScheduleEdit();
      showScheduleFeedback(savedMessage);
      loadSchedules();
    } catch (error) {
      showScheduleFeedback('Error de red al guardar horario.', true);
    }
    return;
  }
  
  // Obtener Franja 1
  const f1StartH = parseInt(scheduleStartHour1.value);
  const f1StartM = scheduleStartMin1.value;
  const f1StartAmpm = scheduleStartAmpm1.value;
  const f1EndH = parseInt(scheduleEndHour1.value);
  const f1EndM = scheduleEndMin1.value;
  const f1EndAmpm = scheduleEndAmpm1.value;
  
  // Validar Franja 1
  if (!f1StartH || !f1StartM || !f1StartAmpm || !f1EndH || !f1EndM || !f1EndAmpm) {
    showScheduleFeedback('Completa Franja 1 (Desde y Hasta).', true);
    return;
  }
  
  // Convertir Franja 1 a 24h
  const f1Start = convertTo24h(f1StartH, f1StartM, f1StartAmpm);
  const f1End = convertTo24h(f1EndH, f1EndM, f1EndAmpm);
  
  // Obtener Franja 2 (opcional)
  const f2StartH = parseInt(scheduleStartHour2.value || 0);
  const f2StartM = scheduleStartMin2.value;
  const f2StartAmpm = scheduleStartAmpm2.value;
  const f2EndH = parseInt(scheduleEndHour2.value || 0);
  const f2EndM = scheduleEndMin2.value;
  const f2EndAmpm = scheduleEndAmpm2.value;
  
  // Construir datos con franjas
  const franjas = [{ inicio: f1Start, fin: f1End }];
  
  // Agregar Franja 2 si está completa
  if (f2StartH && f2StartM && f2StartAmpm && f2EndH && f2EndM && f2EndAmpm) {
    const f2Start = convertTo24h(f2StartH, f2StartM, f2StartAmpm);
    const f2End = convertTo24h(f2EndH, f2EndM, f2EndAmpm);
    franjas.push({ inicio: f2Start, fin: f2End });
  }
  
  const franjas_json = JSON.stringify({
    estado: 'activo',
    franjas
  });
  
  try {
    const token = localStorage.getItem('token');
    const body = JSON.stringify({
      hora_inicio: f1Start,
      hora_fin: f1End,
      dias: selectedDays.join(','),
      franjas_json
    });
    
    const url = editingScheduleId ? `/api/horarios/${editingScheduleId}` : '/api/horarios';
    const method = editingScheduleId ? 'PUT' : 'POST';
    
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body
    });
    
    const result = await response.json();
    if (!response.ok) {
      showScheduleFeedback(result.message || 'No se pudo guardar el horario.', true);
      return;
    }
    
    const savedMessage = editingScheduleId ? 'Horario actualizado correctamente.' : 'Horario guardado correctamente.';
    clearScheduleEdit();
    showScheduleFeedback(savedMessage);
    loadSchedules();
  } catch (error) {
    showScheduleFeedback('Error de red al guardar horario.', true);
  }
});

adminDate.addEventListener('change', loadAppointments);

// Copiar link al portapapeles
copyLinkBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(bookingLinkInput.value);
    showAdminFeedback('Link copiado al portapapeles!', false);
  } catch (error) {
    // Fallback para navegadores que no soportan clipboard API
    bookingLinkInput.select();
    document.execCommand('copy');
    showAdminFeedback('Link copiado al portapapeles!', false);
  }
});

setToday();
loadUserInfo();
loadAppointments();
loadServices();
loadSchedules();

logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('token');
  window.location.href = '/login';
});
