const cancelButton = document.getElementById('cancel-button');
const cancelMessage = document.getElementById('cancel-message');
const cancelDetails = document.getElementById('cancel-details');

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

async function cancelAppointment() {
  const slug = getQueryParam('slug');
  const appointmentId = getQueryParam('appointmentId');
  const token = getQueryParam('token');

  if (!slug || !appointmentId || !token) {
    cancelMessage.textContent = 'El enlace de cancelación no es válido.';
    cancelMessage.style.color = '#fb7185';
    cancelButton.disabled = true;
    return;
  }

  cancelButton.disabled = true;
  cancelButton.textContent = 'Cancelando...';

  try {
    const response = await fetch(`/api/public/${slug}/appointments/${appointmentId}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ token })
    });
    const result = await response.json();
    if (!response.ok) {
      cancelMessage.textContent = result.message || 'No se pudo cancelar la cita.';
      cancelMessage.style.color = '#fb7185';
    } else {
      cancelMessage.textContent = result.message;
      cancelMessage.style.color = '#86efac';
      cancelDetails.textContent = 'La cita ha sido cancelada y se notificará al negocio.';
    }
  } catch (error) {
    cancelMessage.textContent = 'Error de conexión al cancelar la cita.';
    cancelMessage.style.color = '#fb7185';
  } finally {
    cancelButton.disabled = true;
    cancelButton.textContent = 'Cancelar mi cita';
  }
}

cancelButton.addEventListener('click', cancelAppointment);
