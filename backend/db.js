const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath);

function initDb() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Tabla negocios
      db.run(`
        CREATE TABLE IF NOT EXISTS negocios (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL,
          slug TEXT UNIQUE,
          subdominio TEXT UNIQUE,
          email TEXT UNIQUE NOT NULL,
          telefono TEXT,
          logo TEXT,
          color TEXT,
          password_hash TEXT
        )
      `);

      // Agregar columnas si no existen
      db.run(`ALTER TABLE negocios ADD COLUMN email TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.error(err);
      });
      db.run(`ALTER TABLE negocios ADD COLUMN password_hash TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.error(err);
      });

      // Tabla servicios
      db.run(`
        CREATE TABLE IF NOT EXISTS servicios (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          negocio_id INTEGER NOT NULL,
          nombre TEXT NOT NULL,
          duracion INTEGER NOT NULL,
          precio REAL,
          descripcion TEXT,
          FOREIGN KEY (negocio_id) REFERENCES negocios (id)
        )
      `);

      // Agregar columna descripcion si no existe (para migración)
      db.run(`ALTER TABLE servicios ADD COLUMN descripcion TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) {
          console.error('Error adding descripcion column:', err);
        }
      });

      // Tabla citas
      db.run(`
        CREATE TABLE IF NOT EXISTS citas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          negocio_id INTEGER NOT NULL,
          cliente_nombre TEXT NOT NULL,
          cliente_email TEXT NOT NULL,
          fecha TEXT NOT NULL,
          hora TEXT NOT NULL,
          servicio_id INTEGER NOT NULL,
          estado TEXT DEFAULT 'pendiente',
          cancel_token TEXT,
          FOREIGN KEY (negocio_id) REFERENCES negocios (id),
          FOREIGN KEY (servicio_id) REFERENCES servicios (id)
        )
      `);
      db.run(`ALTER TABLE citas ADD COLUMN cancel_token TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.error(err);
      });

      // Tabla horarios
      db.run(`
        CREATE TABLE IF NOT EXISTS horarios (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          negocio_id INTEGER NOT NULL,
          hora_inicio TEXT NOT NULL,
          hora_fin TEXT NOT NULL,
          dias TEXT NOT NULL,
          franjas_json TEXT, -- JSON con 2 franjas: {"franjas": [{"inicio": "07:00", "fin": "09:00"}, {"inicio": "14:00", "fin": "18:00"}], "estado": "activo"}
          FOREIGN KEY (negocio_id) REFERENCES negocios (id)
        )
      `, (err) => {
        if (err) reject(err);
        else {
          // Agregar columna franjas_json si no existe
          db.run(`ALTER TABLE horarios ADD COLUMN franjas_json TEXT`, (err) => {
            if (err && !err.message.includes('duplicate column name')) console.error(err);
            else resolve();
          });
        }
      });
    });
  });
}

// Funciones para negocios (ahora usuarios)
function getNegocioById(id) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM negocios WHERE id = ?', [id], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function getNegocioBySlug(slug) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM negocios WHERE slug = ?', [slug], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function getNegocioByEmail(email) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM negocios WHERE email = ?', [email], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function createNegocio(negocio) {
  return new Promise((resolve, reject) => {
    const { nombre, email, telefono, logo, color, password_hash } = negocio;
    const slug = nombre.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const timestamp = Date.now().toString().slice(-5);
    const subdominio = slug + timestamp; // Hacer único con timestamp
    db.run(
      'INSERT INTO negocios (nombre, slug, subdominio, email, telefono, logo, color, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [nombre, slug, subdominio, email, telefono, logo, color, password_hash],
      function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, slug, ...negocio });
      }
    );
  });
}

// Funciones para servicios
function getServices(negocioId) {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM servicios WHERE negocio_id = ?', [negocioId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function getServiceById(id) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM servicios WHERE id = ?', [id], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function getServiceByIdAndNegocio(id, negocioId) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM servicios WHERE id = ? AND negocio_id = ?', [id, negocioId], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function createService(service) {
  return new Promise((resolve, reject) => {
    const { negocio_id, nombre, duracion, precio, descripcion } = service;
    db.run(
      'INSERT INTO servicios (negocio_id, nombre, duracion, precio, descripcion) VALUES (?, ?, ?, ?, ?)',
      [negocio_id, nombre, duracion, precio, descripcion],
      function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, ...service });
      }
    );
  });
}

function updateService(id, service) {
  return new Promise((resolve, reject) => {
    const { negocio_id, nombre, duracion, precio, descripcion } = service;
    db.run(
      'UPDATE servicios SET nombre = ?, duracion = ?, precio = ?, descripcion = ? WHERE id = ? AND negocio_id = ?',
      [nombre, duracion, precio, descripcion, id, negocio_id],
      function(err) {
        if (err) reject(err);
        else if (this.changes === 0) resolve(null);
        else resolve({ id, ...service });
      }
    );
  });
}

function deleteService(id, negocioId) {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM servicios WHERE id = ? AND negocio_id = ?', [id, negocioId], function(err) {
      if (err) reject(err);
      else resolve(this.changes > 0);
    });
  });
}

// Funciones para citas
function getAppointments(negocioId, filters = {}) {
  return new Promise((resolve, reject) => {
    let query = `
      SELECT citas.*, servicios.nombre as servicio_nombre, servicios.duracion as servicio_duracion
      FROM citas
      JOIN servicios ON citas.servicio_id = servicios.id
      WHERE citas.negocio_id = ?
    `;
    const params = [negocioId];

    if (filters.fecha) {
      query += ' AND citas.fecha = ?';
      params.push(filters.fecha);
    }

    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else {
        // Mapear para incluir el objeto servicio
        const appointments = rows.map(row => ({
          ...row,
          servicio: {
            nombre: row.servicio_nombre,
            duracion: row.servicio_duracion
          }
        }));
        resolve(appointments);
      }
    });
  });
}

function getAppointmentById(id) {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT citas.*, servicios.nombre as servicio_nombre, servicios.duracion as servicio_duracion
       FROM citas
       JOIN servicios ON citas.servicio_id = servicios.id
       WHERE citas.id = ?`,
      [id],
      (err, row) => {
        if (err) reject(err);
        else if (!row) resolve(null);
        else resolve({
          ...row,
          servicio: {
            nombre: row.servicio_nombre,
            duracion: row.servicio_duracion
          }
        });
      }
    );
  });
}

function getAppointmentByIdAndNegocio(id, negocioId) {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT citas.*, servicios.nombre as servicio_nombre, servicios.duracion as servicio_duracion
       FROM citas
       JOIN servicios ON citas.servicio_id = servicios.id
       WHERE citas.id = ? AND citas.negocio_id = ?`,
      [id, negocioId],
      (err, row) => {
        if (err) reject(err);
        else if (!row) resolve(null);
        else resolve({
          ...row,
          servicio: {
            nombre: row.servicio_nombre,
            duracion: row.servicio_duracion
          }
        });
      }
    );
  });
}

function updateAppointmentStatus(id, negocioId, status) {
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE citas SET estado = ? WHERE id = ? AND negocio_id = ?',
      [status, id, negocioId],
      function(err) {
        if (err) reject(err);
        else resolve(this.changes > 0);
      }
    );
  });
}

function createAppointment(appointment) {
  return new Promise((resolve, reject) => {
    const { negocio_id, cliente_nombre, cliente_email, fecha, hora, servicio_id, estado, cancel_token } = appointment;
    db.run(
      'INSERT INTO citas (negocio_id, cliente_nombre, cliente_email, fecha, hora, servicio_id, estado, cancel_token) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [negocio_id, cliente_nombre, cliente_email, fecha, hora, servicio_id, estado || 'pendiente', cancel_token || null],
      function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, ...appointment });
      }
    );
  });
}

// Funciones para horarios
function getHorarios(negocioId) {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM horarios WHERE negocio_id = ?', [negocioId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function createHorario(horario) {
  return new Promise((resolve, reject) => {
    const { negocio_id, hora_inicio, hora_fin, dias, franjas_json } = horario;
    db.run(
      'INSERT INTO horarios (negocio_id, hora_inicio, hora_fin, dias, franjas_json) VALUES (?, ?, ?, ?, ?)',
      [negocio_id, hora_inicio, hora_fin, dias, franjas_json || null],
      function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, ...horario });
      }
    );
  });
}

function updateHorario(id, negocioId, horario) {
  return new Promise((resolve, reject) => {
    const { hora_inicio, hora_fin, dias, franjas_json } = horario;
    db.run(
      'UPDATE horarios SET hora_inicio = ?, hora_fin = ?, dias = ?, franjas_json = ? WHERE id = ? AND negocio_id = ?',
      [hora_inicio, hora_fin, dias, franjas_json || null, id, negocioId],
      function(err) {
        if (err) reject(err);
        else resolve(this.changes > 0);
      }
    );
  });
}

function deleteHorario(id, negocioId) {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM horarios WHERE id = ? AND negocio_id = ?', [id, negocioId], function(err) {
      if (err) reject(err);
      else resolve(this.changes > 0);
    });
  });
}

module.exports = {
  initDb,
  getNegocioById,
  getNegocioBySlug,
  getNegocioByEmail,
  createNegocio,
  getServices,
  getServiceById,
  getServiceByIdAndNegocio,
  createService,
  updateService,
  deleteService,
  getAppointments,
  getAppointmentById,
  getAppointmentByIdAndNegocio,
  createAppointment,
  updateAppointmentStatus,
  getHorarios,
  createHorario,
  updateHorario,
  deleteHorario
};
