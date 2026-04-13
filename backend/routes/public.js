const express = require('express');
const crypto = require('crypto');
const { getNegocioBySlug, getServices, createAppointment, getAppointments, getHorarios, getAppointmentById, updateAppointmentStatus } = require('../db');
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

function appointmentOverlaps(appointments, startTime, endTime) {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  return appointments.some((appointment) => {
    const existingStart = parseTimeToMinutes(appointment.hora);
    const existingEnd = parseTimeToMinutes(calculateAppointmentEndTime(appointment.hora, appointment.servicio.duracion));
    return start < existingEnd && existingStart < end;
  });
}

function parseDate(dateString) {
  return dateString && /^\d{4}-\d{2}-\d{2}$/.test(dateString);
}

// GET /api/public/:slug/info - Info pública del negocio
router.get('/:slug/info', async (req, res) => {
  try {
    const negocio = await getNegocioBySlug(req.params.slug);
    if (!negocio) {
      return res.status(404).json({ message: 'Negocio no encontrado.' });
    }
    res.json({ id: negocio.id, nombre: negocio.nombre, color: negocio.color, slug: negocio.slug });
  } catch (error) {
    res.status(500).json({ message: 'Error al cargar info del negocio.' });
  }
});

// GET /api/public/:slug/services - Servicios públicos
router.get('/:slug/services', async (req, res) => {
  try {
    const negocio = await getNegocioBySlug(req.params.slug);
    if (!negocio) {
      return res.status(404).json({ message: 'Negocio no encontrado.' });
    }
    const services = await getServices(negocio.id);
    res.json(services.sort((a, b) => a.duracion - b.duracion));
  } catch (error) {
    res.status(500).json({ message: 'Error al cargar servicios.' });
  }
});

// GET /api/public/:slug/availability - Horarios disponibles
router.get('/:slug/availability', async (req, res) => {
  const { date, serviceId } = req.query;
  if (!parseDate(date) || !serviceId) {
    return res.status(400).json({ message: 'Fecha y servicio son obligatorios.' });
  }

  try {
    const negocio = await getNegocioBySlug(req.params.slug);
    if (!negocio) {
      return res.status(404).json({ message: 'Negocio no encontrado.' });
    }

    const { getServiceById } = require('../db');
    const service = await getServiceById(serviceId);
    if (!service || service.negocio_id !== negocio.id) {
      return res.status(404).json({ message: 'Servicio no encontrado.' });
    }

    const appointments = await getAppointments(negocio.id, { fecha: date });
    const workWindows = await getWorkWindows(negocio.id, date);
    const slots = getAvailableSlots(service.duracion, appointments, workWindows);
    res.json({ slots, service: { nombre: service.nombre, duracion: service.duracion } });
  } catch (error) {
    res.status(500).json({ message: 'Error al calcular disponibilidad.' });
  }
});

// POST /api/public/:slug/appointments - Agendar cita pública
router.post('/:slug/appointments', async (req, res) => {
  const { cliente_nombre, cliente_email, servicio_id, fecha, hora } = req.body;
  if (!cliente_nombre || !cliente_email || !servicio_id || !fecha || !hora) {
    return res.status(400).json({ message: 'Todos los campos son obligatorios.' });
  }

  if (!parseDate(fecha)) {
    return res.status(400).json({ message: 'Fecha inválida.' });
  }

  try {
    const negocio = await getNegocioBySlug(req.params.slug);
    if (!negocio) {
      return res.status(404).json({ message: 'Negocio no encontrado.' });
    }

    const { getServiceById } = require('../db');
    const service = await getServiceById(servicio_id);
    if (!service || service.negocio_id !== negocio.id) {
      return res.status(404).json({ message: 'Servicio no encontrado.' });
    }

    const appointmentStart = parseTimeToMinutes(hora);
    const appointmentEnd = appointmentStart + service.duracion;
    const workWindows = await getWorkWindows(negocio.id, fecha);

    if (!workWindows.some((window) => appointmentStart >= window.start && appointmentEnd <= window.end)) {
      return res.status(400).json({ message: 'La hora está fuera del horario laboral.' });
    }

    const existing = await getAppointments(negocio.id, { fecha });

    if (appointmentOverlaps(existing, hora, calculateAppointmentEndTime(hora, service.duracion))) {
      return res.status(409).json({ message: 'El horario ya está ocupado. Elige otro disponible.' });
    }

    const cancelToken = crypto.randomBytes(16).toString('hex');
    const appointment = await createAppointment({
      negocio_id: negocio.id,
      cliente_nombre,
      cliente_email,
      fecha,
      hora,
      servicio_id,
      estado: 'pendiente',
      cancel_token: cancelToken
    });

    appointment.servicio = service;

    try {
      await sendAppointmentEmails(appointment, negocio, cancelToken);
    } catch (emailError) {
      console.error('Error enviando email:', emailError);
    }

    res.status(201).json({ message: 'Cita agendada correctamente.', appointment });
  } catch (error) {
    console.error('Error agendando cita pública:', error);
    res.status(500).json({ message: 'Error al agendar la cita.' });
  }
});

router.post('/:slug/appointments/:id/cancel', async (req, res) => {
  const { token } = req.body;
  if (!token) {
    return res.status(400).json({ message: 'Token de cancelación requerido.' });
  }

  try {
    const negocio = await getNegocioBySlug(req.params.slug);
    if (!negocio) {
      return res.status(404).json({ message: 'Negocio no encontrado.' });
    }

    const appointment = await getAppointmentById(req.params.id);
    if (!appointment || appointment.negocio_id !== negocio.id || appointment.cancel_token !== token) {
      return res.status(404).json({ message: 'Cita no encontrada o token inválido.' });
    }

    if (appointment.estado === 'cancelada') {
      return res.json({ message: 'Esta cita ya está cancelada.' });
    }

    const updated = await updateAppointmentStatus(req.params.id, negocio.id, 'cancelada');
    if (!updated) {
      return res.status(500).json({ message: 'No se pudo cancelar la cita.' });
    }

    try {
      await sendCancellationEmails(appointment, negocio);
    } catch (emailError) {
      console.error('Error enviando email de cancelación:', emailError);
    }

    res.json({ message: 'Cita cancelada correctamente.' });
  } catch (error) {
    console.error('Error cancelando cita pública:', error);
    res.status(500).json({ message: 'Error al cancelar la cita.' });
  }
});

module.exports = router;