const express = require('express');
const crypto = require('crypto');
const {
  getAppointments,
  createAppointment,
  getServiceByIdAndNegocio,
  getHorarios,
  getAppointmentByIdAndNegocio,
  updateAppointmentStatus
} = require('../db');
const { getAvailableSlots, calculateAppointmentEndTime, parseTimeToMinutes } = require('../utils/availability');
const { sendAppointmentEmails, sendCancellationEmails } = require('../utils/email');
const router = express.Router();

function parseDate(dateString) {
  return dateString && /^\d{4}-\d{2}-\d{2}$/.test(dateString);
}

function getDayNumber(dateString) {
  const date = new Date(dateString);
  return date.getDay();
}

function buildWorkWindows(horarios, date) {
  const dayNumber = getDayNumber(date);
  return horarios
    .filter((horario) => horario.dias.split(',').map(Number).includes(dayNumber))
    .map((horario) => ({
      start: parseTimeToMinutes(horario.hora_inicio),
      end: parseTimeToMinutes(horario.hora_fin)
    }));
}

async function getWorkWindows(negocioId, date) {
  const horarios = await getHorarios(negocioId);
  const windows = buildWorkWindows(horarios, date);
  if (windows.length > 0) return windows;
  return [
    {
      start: parseTimeToMinutes(process.env.WORK_START || '09:00'),
      end: parseTimeToMinutes(process.env.WORK_END || '18:00')
    }
  ];
}

function isWithinWorkWindows(start, end, windows) {
  return windows.some((window) => start >= window.start && end <= window.end);
}

function appointmentOverlaps(existing, startTime, endTime) {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  return existing.some((appointment) => {
    const existingStart = parseTimeToMinutes(appointment.hora);
    const existingEnd = parseTimeToMinutes(calculateAppointmentEndTime(appointment.hora, appointment.servicio.duracion));
    return start < existingEnd && existingStart < end;
  });
}

router.get('/availability', async (req, res) => {
  const { date, serviceId } = req.query;
  if (!parseDate(date) || !serviceId) {
    return res.status(400).json({ message: 'Fecha y servicio son obligatorios.' });
  }

  try {
    const service = await getServiceByIdAndNegocio(serviceId, req.user.id);
    if (!service) {
      return res.status(404).json({ message: 'Servicio no encontrado.' });
    }

    const appointments = await getAppointments(req.user.id, { fecha: date });
    const workWindows = await getWorkWindows(req.user.id, date);
    const slots = getAvailableSlots(service.duracion, appointments, workWindows);
    res.json({ slots, service: { nombre: service.nombre, duracion: service.duracion } });
  } catch (error) {
    res.status(500).json({ message: 'Error al calcular los horarios disponibles.' });
  }
});

router.get('/', async (req, res) => {
  const date = req.query.date;
  try { 
    const appointments = await getAppointments(req.user.id, date ? { fecha: date } : {});
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Error al cargar las citas.' });
  }
});

router.post('/', async (req, res) => {
  const { cliente_nombre, cliente_email, servicio_id, fecha, hora } = req.body;
  if (!cliente_nombre || !cliente_email || !servicio_id || !fecha || !hora) {
    return res.status(400).json({ message: 'Todos los campos son obligatorios.' });
  }

  if (!parseDate(fecha)) {
    return res.status(400).json({ message: 'Fecha inválida.' });
  }

  try {
    const service = await getServiceByIdAndNegocio(servicio_id, req.user.id);
    if (!service) {
      return res.status(404).json({ message: 'Servicio no encontrado.' });
    }

    const appointmentStart = parseTimeToMinutes(hora);
    const appointmentEnd = appointmentStart + service.duracion;
    const workWindows = await getWorkWindows(req.user.id, fecha);

    if (!isWithinWorkWindows(appointmentStart, appointmentEnd, workWindows)) {
      return res.status(400).json({ message: 'La hora de la cita está fuera del horario laboral.' });
    }

    const workStart = Math.min(...workWindows.map((w) => w.start));
    if ((appointmentStart - workStart) % 15 !== 0) {
      return res.status(400).json({ message: 'La hora debe ser en intervalos de 15 minutos.' });
    }

    const existing = await getAppointments(req.user.id, { fecha });

    if (appointmentOverlaps(existing, hora, calculateAppointmentEndTime(hora, service.duracion))) {
      return res.status(409).json({ message: 'El horario ya está ocupado. Elige otro disponible.' });
    }

    const cancelToken = crypto.randomBytes(16).toString('hex');
    const appointment = await createAppointment({
      negocio_id: req.user.id,
      cliente_nombre,
      cliente_email,
      fecha,
      hora,
      servicio_id,
      estado: 'pendiente',
      cancel_token: cancelToken
    });

    appointment.servicio = service; // Agregar el servicio al appointment para el email

    try {
      await sendAppointmentEmails(appointment, req.user, cancelToken);
    } catch (emailError) {
      console.error('Error enviando email:', emailError);
      // No fallar la creación de la cita por error de email
    }
    res.status(201).json({ message: 'Cita agendada correctamente.', appointment });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al agendar la cita.' });
  }
});

router.patch('/:id/cancel', async (req, res) => {
  try {
    const appointment = await getAppointmentByIdAndNegocio(req.params.id, req.user.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Cita no encontrada.' });
    }
    if (appointment.estado === 'cancelada') {
      return res.json({ message: 'Esta cita ya está cancelada.' });
    }

    const updated = await updateAppointmentStatus(req.params.id, req.user.id, 'cancelada');
    if (!updated) {
      return res.status(500).json({ message: 'No se pudo cancelar la cita.' });
    }

    try {
      await sendCancellationEmails(appointment, req.user);
    } catch (emailError) {
      console.error('Error enviando email de cancelación:', emailError);
    }

    res.json({ message: 'Cita cancelada correctamente.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al cancelar la cita.' });
  }
});

module.exports = router;

