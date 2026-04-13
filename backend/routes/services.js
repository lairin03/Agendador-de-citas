const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const services = await db.getServices(req.user.id);
    res.json(services.sort((a, b) => a.duracion - b.duracion));
  } catch (error) {
    res.status(500).json({ message: 'Error al cargar los servicios.' });
  }
});

router.post('/', async (req, res) => {
  const { nombre, duracion, precio, descripcion } = req.body;
  if (!nombre || !duracion) {
    return res.status(400).json({ message: 'Nombre y duración son obligatorios.' });
  }

  try {
    const service = await db.createService({
      negocio_id: req.user.id,
      nombre,
      duracion,
      precio: precio || null,
      descripcion: descripcion || null
    });
    res.status(201).json(service);
  } catch (error) {
    res.status(500).json({ message: 'Error al crear el servicio.' });
  }
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, duracion, precio, descripcion } = req.body;
  if (!nombre || !duracion) {
    return res.status(400).json({ message: 'Nombre y duración son obligatorios.' });
  }

  try {
    // Verificar que el servicio pertenezca al usuario
    const existingService = await db.getServiceByIdAndNegocio(id, req.user.id);
    if (!existingService) {
      return res.status(404).json({ message: 'Servicio no encontrado.' });
    }

    const service = await db.updateService(id, {
      negocio_id: req.user.id,
      nombre,
      duracion,
      precio: precio || null,
      descripcion: descripcion || null
    });
    if (!service) {
      return res.status(404).json({ message: 'Servicio no encontrado.' });
    }
    res.json(service);
  } catch (error) {
    res.status(500).json({ message: 'Error al actualizar el servicio.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const service = await db.deleteService(req.params.id, req.user.id);
    if (!service) {
      return res.status(404).json({ message: 'Servicio no encontrado.' });
    }
    res.json({ message: 'Servicio eliminado.' });
  } catch (error) {
    res.status(500).json({ message: 'Error al eliminar el servicio.' });
  }
});

module.exports = router;
