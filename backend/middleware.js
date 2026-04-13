const jwt = require('jsonwebtoken');
const { getNegocioById } = require('./db');

async function authMiddleware(req, res, next) {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ message: 'Acceso denegado. Token requerido.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const negocio = await getNegocioById(decoded.id);
    if (!negocio) {
      return res.status(401).json({ message: 'Usuario no encontrado.' });
    }
    req.user = negocio;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token inválido.' });
  }
}

module.exports = { authMiddleware };