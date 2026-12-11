/* ========================================
   Centro de Salud San Gabriel — Frontend JS
   Vista de trabajo unificada con drawers
   ======================================== */

// Configuración de la API (misma que el backend, ruta relativa)
const API_BASE = '';

// Datos de referencia (catálogos)
const MEDICOS = [
  'Dra. Ana López',
  'Dr. Carlos Méndez',
  'Dra. Elena Rojas',
  'Dr. Martín Silva',
  'Dra. Sofía Vargas',
];

const MOTIVOS = [
  'Consulta general',
  'Control de rutina',
  'Urgencia',
  'Control postoperatorio',
  'Vacunación',
  'Examen médico general',
];

// Estado de la aplicación
const state = {
  pacientes: [],
  citas: [],
  atenciones: [],
};

// Elementos del DOM
const els = {
  apiStatusDot: document.querySelector('.status-dot'),
  apiStatusText: document.querySelector('.status-text'),
  tablaPacientes: document.querySelector('#tabla-pacientes tbody'),
  estadoPacientes: document.getElementById('estado-pacientes'),
  buscarPaciente: document.getElementById('buscar-paciente'),
  selectPacienteCita: document.getElementById('cita-paciente'),
  selectMotivo: document.getElementById('cita-motivo'),
  selectMedico: document.getElementById('cita-medico'),
  selectCitaAtencion: document.getElementById('atencion-cita'),
  forms: {
    paciente: document.getElementById('form-paciente'),
    cita: document.getElementById('form-cita'),
    atencion: document.getElementById('form-atencion'),
  },
  drawers: {
    paciente: document.getElementById('drawer-paciente'),
    cita: document.getElementById('drawer-cita'),
    atencion: document.getElementById('drawer-atencion'),
  },
};

// ==================== Utilidades ====================

function setApiStatus(online, mensaje = '') {
  const dot = els.apiStatusDot;
  const text = els.apiStatusText;
  if (!dot || !text) return;
  if (online) {
    dot.classList.add('online');
    text.textContent = mensaje || 'Conectado a la API';
    text.style.color = 'var(--color-success)';
  } else {
    dot.classList.remove('online');
    text.textContent = mensaje || 'Sin conexión a la API';
    text.style.color = 'var(--color-danger)';
  }
}

function mostrarAlerta(mensaje, tipo = 'error') {
  const existente = document.querySelector('.alerta-flash');
  if (existente) existente.remove();

  const el = document.createElement('div');
  el.className = `alerta-flash alerta-${tipo}`;
  el.setAttribute('aria-live', 'polite');
  el.textContent = mensaje;
  el.style.cssText = `
    position: fixed;
    top: var(--space-6);
    left: 50%;
    transform: translateX(-50%);
    padding: var(--space-3) var(--space-5);
    border-radius: var(--radius-md);
    color: #fff;
    font-weight: var(--font-weight-semibold);
    font-size: var(--font-size-sm);
    z-index: 3000;
    box-shadow: var(--shadow-lg);
    animation: slideIn 0.3s ease;
  `;
  el.style.background = tipo === 'error' ? 'var(--color-danger)' : 'var(--color-success)';

  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function escapeHtml(texto) {
  if (texto == null) return '';
  const div = document.createElement('div');
  div.textContent = String(texto);
  return div.innerHTML;
}

function formatoFecha(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('es-CL', {
      year: 'numeric', month: '2-digit', day: '2-digit',
    });
  } catch { return iso; }
}

function formatoFechaHora(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('es-CL', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
}

// ==================== API ====================

async function api(path, opciones = {}) {
  const url = `${API_BASE}${path}`;
  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...opciones,
  };
  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }
  const resp = await fetch(url, config);
  if (!resp.ok) {
    const errorTexto = await resp.text().catch(() => '');
    throw new Error(`HTTP ${resp.status}: ${errorTexto || resp.statusText}`);
  }
  if (resp.status === 204) return null;
  return resp.json();
}

// ==================== Pacientes ====================

async function cargarPacientes() {
  try {
    state.pacientes = await api('/api/pacientes');
    renderPacientes();
    actualizarSelectPacientes();
    setApiStatus(true);
  } catch (err) {
    console.error('Error cargando pacientes:', err);
    setApiStatus(false, 'No se pudo conectar con la API');
    if (els.estadoPacientes) {
      els.estadoPacientes.textContent = 'Error cargando pacientes. Verifique la conexión.';
    }
  }
}

function renderPacientes() {
  const tbody = els.tablaPacientes;
  const estado = els.estadoPacientes;
  const filtro = els.buscarPaciente ? els.buscarPaciente.value.toLowerCase() : '';

  const filtrados = state.pacientes.filter(p =>
    p.nombre.toLowerCase().includes(filtro) ||
    p.dni.toLowerCase().includes(filtro)
  );

  if (!tbody) return;

  if (filtrados.length === 0) {
    tbody.innerHTML = '';
    if (estado) {
      estado.textContent = state.pacientes.length === 0
        ? 'No hay pacientes registrados. Use "Nuevo Paciente" para agregar uno.'
        : 'No se encontraron pacientes con ese criterio.';
    }
    return;
  }

  if (estado) estado.textContent = '';

  tbody.innerHTML = filtrados.map(p => `
    <tr>
      <td><strong>${escapeHtml(p.nombre)}</strong></td>
      <td>${escapeHtml(p.dni)}</td>
      <td>${formatoFecha(p.fechaNacimiento)}</td>
      <td>${escapeHtml(p.telefono || '-')}</td>
      <td class="text-center">
        <button class="btn btn-secondary btn-eliminar-paciente"
                data-id="${p.id}"
                aria-label="Eliminar paciente ${escapeHtml(p.nombre)}">
          <span aria-hidden="true">🗑️</span>
        </button>
      </td>
    </tr>
  `).join('');

  // Vincular eventos de eliminar
  tbody.querySelectorAll('.btn-eliminar-paciente').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id, 10);
      eliminarPaciente(id);
    });
  });
}

async function eliminarPaciente(id) {
  const paciente = state.pacientes.find(p => p.id === id);
  if (!paciente) return;
  if (!confirm(`¿Eliminar al paciente "${paciente.nombre}"?`)) return;

  try {
    await api(`/api/pacientes/${id}`, { method: 'DELETE' });
    await cargarPacientes();
    mostrarAlerta('Paciente eliminado correctamente', 'success');
  } catch (err) {
    mostrarAlerta(err.message || 'Error al eliminar paciente');
  }
}

async function registrarPaciente(e) {
  e.preventDefault();
  const form = els.forms.paciente;
  const fd = new FormData(form);
  const datos = {
    nombre: fd.get('nombre'),
    dni: fd.get('dni'),
    fechaNacimiento: fd.get('fechaNacimiento'),
    telefono: fd.get('telefono') || '',
    email: fd.get('email') || '',
  };

  // Validación simple de DNI
  if (!/^\d{7,8}[0-9kK]$/.test(datos.dni.replace(/[^0-9kK]/g, ''))) {
    mostrarAlerta('DNI inválido (formato: 12345678-9)');
    return;
  }

  try {
    await api('/api/pacientes', { method: 'POST', body: datos });
    cerrarDrawer('paciente');
    form.reset();
    await cargarPacientes();
    mostrarAlerta('Paciente registrado correctamente', 'success');
  } catch (err) {
    mostrarAlerta(err.message || 'Error al registrar paciente');
  }
}

function actualizarSelectPacientes() {
  const select = els.selectPacienteCita;
  if (!select) return;
  const valorActual = select.value;
  select.innerHTML = '<option value="">Seleccionar paciente…</option>';
  state.pacientes.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `${p.nombre} (${p.dni})`;
    select.appendChild(opt);
  });
  select.value = valorActual;
}

// ==================== Citas ====================

async function cargarCitas() {
  try {
    state.citas = await api('/api/citas');
    actualizarSelectCitas();
  } catch (err) {
    console.error('Error cargando citas:', err);
  }
}

function actualizarSelectCitas() {
  const select = els.selectCitaAtencion;
  if (!select) return;
  select.innerHTML = '<option value="">Seleccionar cita…</option>';
  state.citas.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `Cita #${c.id} — ${formatoFechaHora(c.fechaCita)}`;
    select.appendChild(opt);
  });
}

function inicializarCatalogos() {
  // Motivos
  const selectMotivo = els.selectMotivo;
  if (selectMotivo) {
    selectMotivo.innerHTML = '<option value="">Seleccionar motivo…</option>';
    MOTIVOS.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      selectMotivo.appendChild(opt);
    });
  }

  // Médicos
  const selectMedico = els.selectMedico;
  if (selectMedico) {
    selectMedico.innerHTML = '<option value="">Seleccionar médico…</option>';
    MEDICOS.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      selectMedico.appendChild(opt);
    });
  }
}

async function registrarCita(e) {
  e.preventDefault();
  const form = els.forms.cita;
  const fd = new FormData(form);
  const datos = {
    pacienteId: parseInt(fd.get('pacienteId'), 10),
    fechaCita: fd.get('fechaCita'),
    motivo: fd.get('motivo'),
    medico: fd.get('medico') || '',
  };

  if (!datos.pacienteId) {
    mostrarAlerta('Seleccione un paciente');
    return;
  }
  if (!datos.fechaCita) {
    mostrarAlerta('Seleccione una fecha y hora');
    return;
  }
  if (!datos.motivo) {
    mostrarAlerta('Seleccione un motivo');
    return;
  }
  if (!datos.medico) {
    mostrarAlerta('Seleccione un médico');
    return;
  }

  try {
    await api('/api/citas', { method: 'POST', body: datos });
    cerrarDrawer('cita');
    form.reset();
    await cargarCitas();
    mostrarAlerta('Cita agendada correctamente', 'success');
  } catch (err) {
    mostrarAlerta(err.message || 'Error al agendar cita');
  }
}

async function eliminarCita(id) {
  if (!confirm('¿Eliminar esta cita?')) return;
  try {
    await api(`/api/citas/${id}`, { method: 'DELETE' });
    await cargarCitas();
    mostrarAlerta('Cita eliminada', 'success');
  } catch (err) {
    mostrarAlerta(err.message || 'Error al eliminar cita');
  }
}

// ==================== Atenciones ====================

async function cargarAtenciones() {
  try {
    state.atenciones = await api('/api/atenciones');
  } catch (err) {
    console.error('Error cargando atenciones:', err);
  }
}

async function registrarAtencion(e) {
  e.preventDefault();
  const form = els.forms.atencion;
  const fd = new FormData(form);
  const datos = {
    citaId: parseInt(fd.get('citaId'), 10),
    diagnostico: fd.get('diagnostico'),
    tratamiento: fd.get('tratamiento') || '',
    observaciones: fd.get('observaciones') || '',
  };

  if (!datos.citaId) {
    mostrarAlerta('Seleccione una cita');
    return;
  }
  if (!datos.diagnostico) {
    mostrarAlerta('Ingrese un diagnóstico');
    return;
  }

  try {
    await api('/api/atenciones', { method: 'POST', body: datos });
    cerrarDrawer('atencion');
    form.reset();
    await cargarAtenciones();
    mostrarAlerta('Atención registrada correctamente', 'success');
  } catch (err) {
    mostrarAlerta(err.message || 'Error al registrar atención');
  }
}

// ==================== Drawers ====================

function abrirDrawer(tipo) {
  const drawer = els.drawers[tipo];
  if (drawer) {
    drawer.setAttribute('aria-hidden', 'false');
    drawer.style.display = 'flex';
    // Enfocar primer input
    const primerInput = drawer.querySelector('input, select, textarea');
    if (primerInput) primerInput.focus();
  }
}

function cerrarDrawer(tipo) {
  const drawer = els.drawers[tipo];
  if (drawer) {
    drawer.setAttribute('aria-hidden', 'true');
    drawer.style.display = 'none';
  }
}

// Cerrar drawer al hacer clic en backdrop (ya está en HTML onclick)
// Cerrar con tecla ESC
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['paciente', 'cita', 'atencion'].forEach(tipo => {
      const drawer = els.drawers[tipo];
      if (drawer && drawer.getAttribute('aria-hidden') === 'false') {
        cerrarDrawer(tipo);
      }
    });
  });
});

// ==================== Navegación (unificada, sin pestañas fragmentadas) ====================

// No hay navegación fragmentada; todo está en la vista principal.
// Los botones de la toolbar abren los drawers correspondientes.

// ==================== Inicialización ====================

document.addEventListener('DOMContentLoaded', () => {
  // Conectar formularios
  if (els.forms.paciente) els.forms.paciente.addEventListener('submit', registrarPaciente);
  if (els.forms.cita) els.forms.cita.addEventListener('submit', registrarCita);
  if (els.forms.atencion) els.forms.atencion.addEventListener('submit', registrarAtencion);

  // Inicializar catálogos (médicos, motivos)
  inicializarCatalogos();

  // Buscar pacientes en tiempo real
  if (els.buscarPaciente) {
    els.buscarPaciente.addEventListener('input', () => {
      renderPacientes();
    });
  }

  // Probar conexión con la API al iniciar
  fetch(`${API_BASE}/api/pacientes`, { method: 'GET' })
    .then(() => setApiStatus(true, 'Conectado a la API'))
    .catch(() => setApiStatus(false, 'Sin conexión a la API'));

  // Cargar datos iniciales
  cargarPacientes();
});

// Exponer funciones globales para los botones inline del HTML
window.abrirDrawer = abrirDrawer;
window.cerrarDrawer = cerrarDrawer;
