function formatDateTimeToUtcString(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  const seconds = String(date.getUTCSeconds()).padStart(2, '0');
  return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
}

function formatLocalDateTime(dateString, timeString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const [hour, minute] = timeString.split(':').map(Number);
  const date = new Date(year, month - 1, day, hour, minute);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const h = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${y}${m}${d}T${h}${min}00`;
}

function calculateEndTime(startTime, duration) {
  const [hour, minute] = startTime.split(':').map(Number);
  const startDate = new Date(0, 0, 0, hour, minute);
  startDate.setMinutes(startDate.getMinutes() + duration);
  const h = String(startDate.getHours()).padStart(2, '0');
  const m = String(startDate.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function createAppointmentIcs(appointment, staffEmail) {
  const timezone = process.env.APP_TIMEZONE || 'UTC';
  const dtstamp = formatDateTimeToUtcString(new Date());
  const dtstart = formatLocalDateTime(appointment.fecha, appointment.hora);
  const endTime = calculateEndTime(appointment.hora, appointment.servicio.duracion);
  const dtend = formatLocalDateTime(appointment.fecha, endTime);
  const uid = `appointment-${appointment.fecha}-${appointment.hora}-${Math.random().toString(36).substring(2, 8)}`;
  const summary = `Cita de ${appointment.cliente_nombre} - ${appointment.servicio.nombre}`;
  const description = `Servicio: ${appointment.servicio.nombre}\nDuración: ${appointment.servicio.duracion} minutos\nCliente: ${appointment.cliente_nombre}`;
  const organizer = staffEmail || process.env.STAFF_EMAIL || 'manicurista@example.com';

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Agendador Manicurista//ES',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;TZID=${timezone}:${dtstart}`,
    `DTEND;TZID=${timezone}:${dtend}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'LOCATION:Salón de Manicura',
    `ORGANIZER;CN=Manicurista:mailto:${organizer}`,
    `ATTENDEE;CN=${appointment.cliente_nombre};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${appointment.cliente_email}`,
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  return Buffer.from(ics, 'utf-8');
}

module.exports = { createAppointmentIcs };
