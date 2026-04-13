const STEP_MINUTES = 15;

function parseTimeToMinutes(time) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

function formatMinutesToTime(minutes) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
}

function getWorkWindow() {
  const start = process.env.WORK_START || '09:00';
  const end = process.env.WORK_END || '18:00';
  return { start: parseTimeToMinutes(start), end: parseTimeToMinutes(end) };
}

function rangesOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

function buildAppointmentsRange(appointments) {
  return appointments.map((appointment) => {
    const start = parseTimeToMinutes(appointment.hora);
    const end = start + appointment.servicio.duracion;
    return { start, end };
  });
}

function getAvailableSlots(serviceDuration, appointments, workWindows = []) {
  const windows = workWindows.length > 0 ? workWindows : [getWorkWindow()];
  const busyRanges = buildAppointmentsRange(appointments);
  const availableTimes = [];

  windows.forEach((window) => {
    for (let time = window.start; time + serviceDuration <= window.end; time += STEP_MINUTES) {
      const slotStart = time;
      const slotEnd = time + serviceDuration;
      const blocked = busyRanges.some((range) => rangesOverlap(slotStart, slotEnd, range.start, range.end));
      if (!blocked) {
        availableTimes.push(formatMinutesToTime(slotStart));
      }
    }
  });

  return Array.from(new Set(availableTimes)).sort();
}

function calculateAppointmentEndTime(startTime, duration) {
  const start = parseTimeToMinutes(startTime);
  return formatMinutesToTime(start + duration);
}

module.exports = {
  getAvailableSlots,
  calculateAppointmentEndTime,
  parseTimeToMinutes,
  formatMinutesToTime
};
