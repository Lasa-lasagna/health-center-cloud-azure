const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Servir frontend estático (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'frontend')));

// Catch-all para rutas SPA (devuelve index.html para rutas no-API)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// --- Almacenamiento en memoria (placeholder; sustituir por Azure SQL en fase 3) ---
let pacientes = [];
let citas = [];
let atenciones = [];
let nextId = 1;

// --- Validación de DNI (formato chileno: 7-8 dígitos + verificador) ---
function validarDNI(dni) {
  if (!dni || typeof dni !== 'string') return false;
  const limpio = dni.replace(/[^0-9kK]/g, '');
  return /^\d{7,8}[0-9kK]$/.test(limpio);
}

// --- Validación de fecha ---
function esFechaValida(fecha) {
  if (!fecha) return false;
  const d = new Date(fecha);
  return !isNaN(d.getTime());
}

function esFechaPasada(fecha) {
  if (!esFechaValida(fecha)) return false;
  return new Date(fecha) < new Date();
}

function esFechaFutura(fecha) {
  if (!esFechaValida(fecha)) return false;
  return new Date(fecha) > new Date();
}

// --- Middleware de error global ---
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// --- Rutas: Pacientes ---

app.get('/api/pacientes', (_req, res) => {
  res.json(pacientes);
});

app.post('/api/pacientes', (req, res, next) => {
  const { nombre, dni, fechaNacimiento, telefono, email } = req.body;

  if (!nombre || !dni || !fechaNacimiento) {
    return res.status(400).json({ error: 'nombre, dni y fechaNacimiento son obligatorios' });
  }

  if (!validarDNI(dni)) {
    return res.status(400).json({ error: 'DNI inválido (formato: 12345678-9)' });
  }

  if (!esFechaPasada(fechaNacimiento)) {
    return res.status(400).json({ error: 'fechaNacimiento debe ser una fecha válida en el pasado' });
  }

  if (pacientes.some(p => p.dni === dni)) {
    return res.status(409).json({ error: 'El DNI ya está registrado' });
  }

  const paciente = {
    id: nextId++,
    nombre,
    dni,
    fechaNacimiento,
    telefono: telefono || '',
    email: email || '',
    creadoEn: new Date().toISOString()
  };
  pacientes.push(paciente);
  res.status(201).json(paciente);
});

app.delete('/api/pacientes/:id', (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  const index = pacientes.findIndex(p => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Paciente no encontrado' });
  }
  pacientes.splice(index, 1);
  res.status(204).send();
});

// --- Rutas: Citas ---

app.get('/api/citas', (_req, res) => {
  res.json(citas);
});

app.post('/api/citas', (req, res, next) => {
  const { pacienteId, fechaCita, motivo, medico } = req.body;

  if (!pacienteId || !fechaCita || !motivo) {
    return res.status(400).json({ error: 'pacienteId, fechaCita y motivo son obligatorios' });
  }

  if (!esFechaFutura(fechaCita)) {
    return res.status(400).json({ error: 'fechaCita debe ser una fecha futura válida' });
  }

  const pacienteExiste = pacientes.some(p => p.id === pacienteId);
  if (!pacienteExiste) {
    return res.status(404).json({ error: 'Paciente no encontrado' });
  }

  const cita = {
    id: nextId++,
    pacienteId,
    fechaCita,
    motivo: motivo.trim(),
    medico: medico || '',
    estado: 'programada',
    creadoEn: new Date().toISOString()
  };
  citas.push(cita);
  res.status(201).json(cita);
});

app.delete('/api/citas/:id', (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  const index = citas.findIndex(c => c.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Cita no encontrada' });
  }
  citas.splice(index, 1);
  res.status(204).send();
});

// --- Rutas: Atenciones ---

app.get('/api/atenciones', (_req, res) => {
  res.json(atenciones);
});

app.post('/api/atenciones', (req, res, next) => {
  const { citaId, diagnostico, tratamiento, observaciones } = req.body;

  if (!citaId || !diagnostico) {
    return res.status(400).json({ error: 'citaId y diagnostico son obligatorios' });
  }

  const citaExiste = citas.some(c => c.id === citaId);
  if (!citaExiste) {
    return res.status(404).json({ error: 'Cita no encontrada' });
  }

  const atencion = {
    id: nextId++,
    citaId,
    diagnostico: diagnostico.trim(),
    tratamiento: tratamiento || '',
    observaciones: observaciones || '',
    fechaAtencion: new Date().toISOString()
  };
  atenciones.push(atencion);
  res.status(201).json(atencion);
});

app.listen(PORT, () => {
  console.log(`API Centro de Salud San Gabriel escuchando en puerto ${PORT}`);
});

module.exports = app;
