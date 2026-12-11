/* ========================================
   Centro de Salud San Gabriel — Frontend JS
   Conexión con API REST en Azure App Service
   ======================================== */

// Configuración de la API (se puede sobrescribir con variable de entorno)
// Como frontend y backend comparten el mismo dominio, usamos ruta relativa
const API_BASE = (window.API_BASE && window.API_BASE.trim() !== ''
  ? window.API_BASE
  : ''
).replace(/\/+$/, '');

// Estado de la aplicación
const state = {
  pacientes: [],
  citas: [],
  atenciones: [],
};

// Elementos del DOM
const els = {
  apiStatusDot: document.getElementById('api-status-dot') || document.querySelector('.status-dot'),
  apiStatusText: document.getElementById('api-status-text') || document.querySelector('.status-text'),
  tablas: {
    pacientes: document.querySelector('#tabla-pacientes tbody'),
    citas: document.querySelector('#tabla-citas tbody'),
    atenciones: document.querySelector('#tabla-atenciones tbody'),
  },
  forms: {
    paciente: document.getElementById('form-paciente'),
    cita: document.getElementById('form-cita'),
    atencion: document.getElementById('form-atencion'),
  },
};

// ==================== Utilidades ====================

function setApiStatus(online, mensaje = '') {
  const dot = els.apiStatusDot;
  const text = els.apiStatusText;
  if (!dot || !text) return;
  if (online) {
    dot.classList.add('online');
    dot.classList.remove('bg-danger');
    text.textContent = mensaje || 'Conectado a la API';
    text.style.color = 'var(--color-success)';
  } else {
    dot.classList.remove('online');
    text.textContent = mensaje || 'Sin conexión a la API';
    text.style.color = 'var(--color-accent)';
  }
}

function mostrarAlerta(mensaje, tipo = 'error') {
  // Alerta simple usando el propio DOM
  const existente = document.querySelector('.alerta-flash');
  if ( existente ) existente.remove();

  const el = document.createElement('div');
  el.className = `alerta-flash alerta-${tipo}`;
  el.setAttribute('aria-live', 'polite');
  el.textContent = mensaje;
  el.style.cssText = `
    position: fixed;
    top: 90px;
    left: 50%;
    transform: translateX(-50%);
    padding: 0.85rem 1.5rem;
    border-radius: var(--radius);
    color: #fff;
    font-weight: 600;
    font-size: 0.95rem;
    z-index: 2000;
    box-shadow: var(--shadow-hover);
    animation: slideIn 0.3s ease;
  `;
  el.style.background = tipo === 'error' ? 'var(--color-accent)' : 'var(--color-success)';

  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function renderEmpty(tablaId, mensaje = 'No hay registros.') {
  const tbody = document.querySelector(`#${tablaId} tbody`);
  if (!tbody) return;
  tbody.innerHTML = `
    <tr>
      <td colspan="100" class="empty-state">${mensaje}</td>
    </tr>
  `;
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
    setApiStatus(true);
  } catch (err) {
    console.error('Error cargando pacientes:', err);
    setApiStatus(false, 'No se pudo conectar con la API');
    renderEmpty('tabla-pacientes', 'Error cargando pacientes. Verifique la conexión.');
  }
}

function renderPacientes() {
  const tbody = els.tablas.pacientes;
  if (!state.pacientes || state.pacientes.length === 0) {
    renderEmpty('tabla-pacientes', 'No hay pacientes registrados.');
    return;
  }
  tbody.innerHTML = state.pacientes.map(p => `
    <tr>
      <td>${p.id}</td>
      <td><strong>${escapeHtml(p.nombre)}</strong></td>
      <td>${escapeHtml(p.dni)}</td>
      <td>${formatoFecha(p.fechaNacimiento)}</td>
      <td>${escapeHtml(p.telefono || '-')}</td>
      <td>${escapeHtml(p.email || '-')}</td>
      <td>${formatoFecha(p.creadoEn)}</td>
      <td>
        <button class="btn-accion" onclick="eliminarPaciente(${p.id})" aria-label="Eliminar paciente ${p.id}"><span aria-hidden="true">🗑️</span></button>
      </td>
    </tr>
  `).join('');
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

  try {
    await api('/api/pacientes', { method: 'POST', body: datos });
    cerrarModal('paciente');
    form.reset();
    await cargarPacientes();
    mostrarAlerta('Paciente registrado correctamente', 'success');
  } catch (err) {
    mostrarAlerta(err.message || 'Error al registrar paciente');
  }
}

async function eliminarPaciente(id) {
  if (!confirm('¿Eliminar este paciente?')) return;
  try {
    await api(`/api/pacientes/${id}`, { method: 'DELETE' });
    await cargarPacientes();
    mostrarAlerta('Paciente eliminado', 'success');
  } catch (err) {
    mostrarAlerta(err.message || 'Error al eliminar paciente');
  }
}

// ==================== Citas ====================

async function cargarCitas() {
  try {
    state.citas = await api('/api/citas');
    renderCitas();
  } catch (err) {
    console.error('Error cargando citas:', err);
    renderEmpty('tabla-citas', 'Error cargando citas.');
  }
}

function renderCitas() {
  const tbody = els.tablas.citas;
  if (!state.citas || state.citas.length === 0) {
    renderEmpty('tabla-citas', 'No hay citas agendadas.');
    return;
  }
  tbody.innerHTML = state.citas.map(c => `
    <tr>
      <td>${c.id}</td>
      <td>Paciente #${c.pacienteId}</td>
      <td>${formatoFechaHora(c.fechaCita)}</td>
      <td>${escapeHtml(c.motivo)}</td>
      <td>${escapeHtml(c.medico || '-')}</td>
      <td><span class="status-badge status-${c.estado || 'programada'}">${c.estado || 'programada'}</span></td>
      <td>
        <button class="btn-accion" onclick="eliminarCita(${c.id})" aria-label="Eliminar cita ${c.id}"><span aria-hidden="true">🗑️</span></button>
      </td>
    </tr>
  `).join('');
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

  try {
    await api('/api/citas', { method: 'POST', body: datos });
    cerrarModal('cita');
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
    renderAtenciones();
  } catch (err) {
    console.error('Error cargando atenciones:', err);
    renderEmpty('tabla-atenciones', 'Error cargando atenciones.');
  }
}

function renderAtenciones() {
  const tbody = els.tablas.atenciones;
  if (!state.atenciones || state.atenciones.length === 0) {
    renderEmpty('tabla-atenciones', 'No hay atenciones registradas.');
    return;
  }
  tbody.innerHTML = state.atenciones.map(a => `
    <tr>
      <td>${a.id}</td>
      <td>Cita #${a.citaId}</td>
      <td>${escapeHtml(a.diagnostico)}</td>
      <td>${escapeHtml(a.tratamiento || '-')}</td>
      <td>${formatoFecha(a.fechaAtencion)}</td>
      <td>${escapeHtml(a.observaciones || '-')}</td>
    </tr>
  `).join('');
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

  try {
    await api('/api/atenciones', { method: 'POST', body: datos });
    cerrarModal('atencion');
    form.reset();
    await cargarAtenciones();
    mostrarAlerta('Atención registrada correctamente', 'success');
  } catch (err) {
    mostrarAlerta(err.message || 'Error al registrar atención');
  }
}

// ==================== Modals ====================

function abrirModal(tipo) {
  const modal = document.getElementById(`modal-${tipo}`);
  if (modal) modal.style.display = 'flex';
}

function cerrarModal(tipo) {
  const modal = document.getElementById(`modal-${tipo}`);
  if (modal) modal.style.display = 'none';
}

// Cerrar modal al hacer clic fuera del contenido
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', () => {
    const modal = overlay.parentElement;
    if (modal) modal.style.display = 'none';
  });
});

// ==================== Navegación ====================

document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const seccion = link.dataset.section;
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    link.classList.add('active');
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(seccion).classList.add('active');

    // Cargar datos de la sección activa
    if (seccion === 'pacientes') cargarPacientes();
    if (seccion === 'citas') cargarCitas();
    if (seccion === 'atenciones') cargarAtenciones();
  });
});

// ==================== Inicialización ====================

document.addEventListener('DOMContentLoaded', () => {
  // Conectar formularios
  if (els.forms.paciente) els.forms.paciente.addEventListener('submit', registrarPaciente);
  if (els.forms.cita) els.forms.cita.addEventListener('submit', registrarCita);
  if (els.forms.atencion) els.forms.atencion.addEventListener('submit', registrarAtencion);

  // Probar conexión con la API al iniciar
  fetch(`${API_BASE}/api/pacientes`, { method: 'GET' })
    .then(() => setApiStatus(true, 'Conectado a la API'))
    .catch(() => setApiStatus(false, 'Sin conexión a la API'));

  // Cargar primera sección
  cargarPacientes();
});

// ==================== Helpers ====================

function escapeHtml(texto) {
  if (texto == null) return '';
  const div = document.createElement('div');
  div.textContent = String(texto);
  return div.innerHTML;
}

function formatoFecha(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('es-CL', { year: 'numeric', month: '2-digit', day: '2-digit' });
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

// Exponer funciones globales para los botones inline del HTML
window.abrirModal = abrirModal;
window.cerrarModal = cerrarModal;
window.eliminarPaciente = eliminarPaciente;
window.eliminarCita = eliminarCita;
