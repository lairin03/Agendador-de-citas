const express = require('express');
const { getHorarios, createHorario, updateHorario, deleteHorario } = require('../db');
const router = express.Router();

function validateTime(time) {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
}

function validateFranjasJson(franjas_json) {
  try {
    const data = JSON.parse(franjas_json);
    
    if (data.estado === 'no_laboro') {
      return true; // "No laboro" es válido
    }
    
    if (!data.franjas || !Array.isArray(data.franjas)) {
      return false;
    }
    
    for (const franja of data.franjas) {
      if (!franja.inicio || !franja.fin) {
        return false;
      }
      if (!validateTime(franja.inicio) || !validateTime(franja.fin)) {
        return false;
      }
      if (franja.inicio >= franja.fin) {
        return false;
      }
    }
    
    return true;
  } catch (e) {
    return false;
  }
}

router.get('/', async (req, res) => {
  try {
    const horarios = await getHorarios(req.user.id);
    res.json(horarios);
  } catch (error) {
    res.status(500).json({ message: 'Error al cargar los horarios.' });
  }
});

router.post('/', async (req, res) => {
  const { hora_inicio, hora_fin, dias, franjas_json } = req.body;
  
  if (!hora_inicio || !hora_fin || !dias) {
    return res.status(400).json({ message: 'Hora inicio, fin y días son obligatorios.' });
  }
  
  if (!validateTime(hora_inicio) || !validateTime(hora_fin)) {
    return res.status(400).json({ message: 'Formato de hora inválido.' });
  }
  
  if (hora_inicio >= hora_fin) {
    return res.status(400).json({ message: 'La hora de inicio debe ser anterior a la de fin.' });
  }
  
  if (franjas_json && !validateFranjasJson(franjas_json)) {
    return res.status(400).json({ message: 'Formato de franjas_json inválido.' });
  }
  
  try {
    const horario = await createHorario({
      negocio_id: req.user.id,
      hora_inicio,
      hora_fin,
      dias,
      franjas_json: franjas_json || null
    });
    res.status(201).json(horario);
  } catch (error) {
    res.status(500).json({ message: 'Error al guardar el horario.' });
  }
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { hora_inicio, hora_fin, dias, franjas_json } = req.body;
  
  if (!hora_inicio || !hora_fin || !dias) {
    return res.status(400).json({ message: 'Hora inicio, fin y días son obligatorios.' });
  }
  
  if (!validateTime(hora_inicio) || !validateTime(hora_fin)) {
    return res.status(400).json({ message: 'Formato de hora inválido.' });
  }
  
  if (hora_inicio >= hora_fin) {
    return res.status(400).json({ message: 'La hora de inicio debe ser anterior a la de fin.' });
  }
  
  if (franjas_json && !validateFranjasJson(franjas_json)) {
    return res.status(400).json({ message: 'Formato de franjas_json inválido.' });
  }
  
  try {
    const updated = await updateHorario(id, req.user.id, {
      hora_inicio,
      hora_fin,
      dias,
      franjas_json: franjas_json || null
    });
    
    if (!updated) {
      return res.status(404).json({ message: 'Horario no encontrado.' });
    }
    
    res.json({
      id: Number(id),
      negocio_id: req.user.id,
      hora_inicio,
      hora_fin,
      dias,
      franjas_json: franjas_json || null
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al actualizar el horario.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await deleteHorario(req.params.id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Horario no encontrado.' });
    }
    res.json({ message: 'Horario eliminado.' });
  } catch (error) {
    res.status(500).json({ message: 'Error al eliminar el horario.' });
  }
});

module.exports = router;
