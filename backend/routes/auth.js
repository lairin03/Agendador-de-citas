const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getNegocioByEmail, createNegocio } = require('../db');
const router = express.Router();

// Registro
router.post('/register', async (req, res) => {
  const { nombre, email, password } = req.body;
  if (!nombre || !email || !password) {
    return res.status(400).json({ message: 'Nombre, email y password son obligatorios.' });
  }

  try {
    const existing = await getNegocioByEmail(email);
    if (existing) {
      return res.status(409).json({ message: 'El email ya está registrado.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const negocio = await createNegocio({
      nombre,
      email,
      password_hash
    });

    const token = jwt.sign({ id: negocio.id, email: negocio.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
    res.status(201).json({ token, negocio: { id: negocio.id, nombre: negocio.nombre, email: negocio.email, slug: negocio.slug } });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ message: 'Error al registrar.' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email y password son obligatorios.' });
  }

  try {
    const negocio = await getNegocioByEmail(email);
    if (!negocio || !await bcrypt.compare(password, negocio.password_hash)) {
      return res.status(401).json({ message: 'Credenciales inválidas.' });
    }

    const token = jwt.sign({ id: negocio.id, email: negocio.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
    res.json({ token, negocio: { id: negocio.id, nombre: negocio.nombre, email: negocio.email } });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ message: 'Error al iniciar sesión.' });
  }
});

module.exports = router;