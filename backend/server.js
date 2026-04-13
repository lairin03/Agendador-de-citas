const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { initDb } = require('./db');
const servicesRouter = require('./routes/services');
const appointmentsRouter = require('./routes/appointments');
const authRouter = require('./routes/auth');
const publicRouter = require('./routes/public');
const horariosRouter = require('./routes/horarios');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Rutas de auth sin middleware
app.use('/api/auth', authRouter);

// Rutas públicas sin middleware
app.use('/api/public', publicRouter);

// Middleware simple para testing (sin autenticación real)
const testMiddleware = (req, res, next) => {
  req.user = { 
    id: 1, 
    nombre: 'Test User',
    slug: 'test-user',
    email: 'test@example.com'
  };
  next();
};

// Aplicar middleware de testing a rutas protegidas
app.use('/api/services', testMiddleware, servicesRouter);
app.use('/api/appointments', testMiddleware, appointmentsRouter);
app.use('/api/horarios', testMiddleware, horariosRouter);

// Endpoint para obtener info del usuario
app.get('/api/user', testMiddleware, (req, res) => {
  res.json(req.user);
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'admin.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'login.html'));
});

app.get('/booking/:slug', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'booking.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`Servidor iniciado en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Error inicializando la base de datos:', error);
    process.exit(1);
  }
})();
