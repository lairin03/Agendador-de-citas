const nodemailer = require('nodemailer');
const { createAppointmentIcs } = require('./ics');

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.example.com',
    port: Number(process.env.EMAIL_PORT || 587),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER || '',
      pass: process.env.EMAIL_PASS || ''
    }
  });
}

async function sendAppointmentEmails(appointment, negocio, cancelToken) {
  const transporter = createTransporter();
  const staffEmail = negocio.email;
  const subject = `Cita confirmada: ${appointment.servicio.nombre}`;
  const icsAttachment = createAppointmentIcs(appointment, staffEmail);
  const cancelUrl = `${process.env.APP_URL || 'http://localhost:3002'}/cancel.html?slug=${negocio.slug}&appointmentId=${appointment.id || ''}&token=${cancelToken}`;
  const textBody = `Hola ${appointment.cliente_nombre},\n\nTu cita ha sido confirmada:\nServicio: ${appointment.servicio.nombre}\nFecha: ${appointment.fecha}\nHora: ${appointment.hora}\n\nPuedes cancelar la cita si es necesario desde este enlace:\n${cancelUrl}\n\nGracias por reservar con ${negocio.nombre}.`;
  const htmlBody = `<p>Hola <strong>${appointment.cliente_nombre}</strong>,</p><p>Tu cita ha sido confirmada:</p><ul><li><strong>Servicio:</strong> ${appointment.servicio.nombre}</li><li><strong>Fecha:</strong> ${appointment.fecha}</li><li><strong>Hora:</strong> ${appointment.hora}</li></ul><p>Adjuntamos un archivo <strong>.ics</strong> para que lo agregues a tu calendario.</p><p>Si necesitas cancelar la cita, puedes hacerlo desde <a href="${cancelUrl}">este enlace</a>.</p>`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || `no-reply@${process.env.EMAIL_HOST || 'example.com'}`,
    to: appointment.cliente_email,
    subject,
    text: textBody,
    html: htmlBody,
    attachments: [
      {
        filename: 'cita.ics',
        content: icsAttachment,
        contentType: 'text/calendar'
      }
    ]
  });

  if (staffEmail) {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `no-reply@${process.env.EMAIL_HOST || 'example.com'}`,
      to: staffEmail,
      subject: `Nueva cita agendada: ${appointment.servicio.nombre}`,
      text: `Se ha agendado una nueva cita:\nCliente: ${appointment.cliente_nombre}\nServicio: ${appointment.servicio.nombre}\nFecha: ${appointment.fecha}\nHora: ${appointment.hora}`,
      html: `<p>Se ha agendado una nueva cita:</p><ul><li><strong>Cliente:</strong> ${appointment.cliente_nombre}</li><li><strong>Servicio:</strong> ${appointment.servicio.nombre}</li><li><strong>Fecha:</strong> ${appointment.fecha}</li><li><strong>Hora:</strong> ${appointment.hora}</li></ul>`,
      attachments: [
        {
          filename: 'cita.ics',
          content: icsAttachment,
          contentType: 'text/calendar'
        }
      ]
    });
  }
}

async function sendCancellationEmails(appointment, negocio) {
  const transporter = createTransporter();
  const staffEmail = negocio.email;
  const subject = `Cita cancelada: ${appointment.servicio.nombre}`;
  const textBody = `La cita ha sido cancelada:\nCliente: ${appointment.cliente_nombre}\nServicio: ${appointment.servicio.nombre}\nFecha: ${appointment.fecha}\nHora: ${appointment.hora}`;
  const htmlBody = `<p>La cita ha sido cancelada:</p><ul><li><strong>Cliente:</strong> ${appointment.cliente_nombre}</li><li><strong>Servicio:</strong> ${appointment.servicio.nombre}</li><li><strong>Fecha:</strong> ${appointment.fecha}</li><li><strong>Hora:</strong> ${appointment.hora}</li></ul>`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || `no-reply@${process.env.EMAIL_HOST || 'example.com'}`,
    to: appointment.cliente_email,
    subject,
    text: textBody,
    html: htmlBody
  });

  if (staffEmail) {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `no-reply@${process.env.EMAIL_HOST || 'example.com'}`,
      to: staffEmail,
      subject,
      text: textBody,
      html: htmlBody
    });
  }
}

module.exports = { sendAppointmentEmails, sendCancellationEmails };
