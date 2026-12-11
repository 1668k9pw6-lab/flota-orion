// ===== BASE DE DATOS ESTRUCTURADA =====
// Almacén con tablas (misiones, eventos), secuencias e índices.
// Persistido en datos/db.json con escritura atómica.

const fs = require("fs");
const path = require("path");

const { DATOS: DIR } = require("./rutas.js");
if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
const ARCHIVO = path.join(DIR, "db.json");

const ESQUEMA = () => ({
  version: 1,
  tablas: {
    misiones: [],
    eventos: [],
  },
  secuencia: { mision: 0, evento: 0 },
  creado: new Date().toISOString(),
});

function leer() {
  try {
    const j = JSON.parse(fs.readFileSync(ARCHIVO, "utf8"));
    if (!j.tablas) return ESQUEMA();
    j.tablas.misiones = j.tablas.misiones || [];
    j.tablas.eventos = j.tablas.eventos || [];
    j.secuencia = j.secuencia || { mision: 0, evento: 0 };
    return j;
  } catch {
    return ESQUEMA();
  }
}

let DB = leer();

// índice en memoria: id -> misión
const INDICE = new Map();
for (const m of DB.tablas.misiones) INDICE.set(m.id, m);

function persistir() {
  const tmp = ARCHIVO + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(DB, null, 1), "utf8");
  fs.renameSync(tmp, ARCHIVO);
}

function nuevoId(prefijo, contador) {
  DB.secuencia[contador] = (DB.secuencia[contador] || 0) + 1;
  return `${prefijo}-${String(DB.secuencia[contador]).padStart(4, "0")}`;
}

// ---------------- MISIONES ----------------

function crearMision(mision) {
  const numero = (DB.secuencia.mision || 0) + 1;
  const reg = {
    id: nuevoId("M", "mision"),
    numero,
    mision: String(mision).slice(0, 2000),
    objetivo: "",
    estado: "creada", // creada | planificando | en_curso | consolidando | completada | parcial | fallida
    creada: new Date().toISOString(),
    iniciada: null,
    finalizada: null,
    duracion_ms: 0,
    participantes: [],
    plan: "",
    informe: "",
    veredicto: "",
    pasos: [],
    costo: 0,
    tokens: 0,
    herramientas: 0,
    error: null,
  };
  DB.tablas.misiones.push(reg);
  INDICE.set(reg.id, reg);
  persistir();
  return reg;
}

function obtenerMision(id) {
  return INDICE.get(id) || DB.tablas.misiones.find((m) => m.id === id) || null;
}

function actualizarMision(id, patch) {
  const m = obtenerMision(id);
  if (!m) return null;
  Object.assign(m, patch);
  persistir();
  return m;
}

function agregarPaso(id, paso) {
  const m = obtenerMision(id);
  if (!m) return null;
  const n = m.pasos.length + 1;
  const reg = {
    n,
    agente: paso.agente,
    nombre: paso.nombre || paso.agente,
    tarea: paso.tarea || "",
    estado: "pendiente", // pendiente | en_curso | entregado | fallido
    salida: "",
    error: null,
    tokens: 0,
    costo: 0,
    ms: 0,
    inicio: null,
    fin: null,
  };
  m.pasos.push(reg);
  persistir();
  return reg;
}

function actualizarPaso(id, n, patch) {
  const m = obtenerMision(id);
  if (!m) return null;
  const p = m.pasos.find((x) => x.n === n);
  if (!p) return null;
  Object.assign(p, patch);
  persistir();
  return p;
}

// ---------------- EVENTOS ----------------

function evento(misionId, tipo, agente, texto) {
  const reg = {
    id: nuevoId("E", "evento"),
    mision_id: misionId,
    t: new Date().toISOString(),
    tipo,
    agente: agente || null,
    texto: String(texto || "").slice(0, 4000),
  };
  DB.tablas.eventos.push(reg);
  // retención: últimos 3000 eventos
  if (DB.tablas.eventos.length > 3000) {
    DB.tablas.eventos = DB.tablas.eventos.slice(-3000);
  }
  persistir();
  return reg;
}

function eventosDe(misionId, limite = 200) {
  return DB.tablas.eventos.filter((e) => e.mision_id === misionId).slice(-limite);
}

// ---------------- CONSULTAS ----------------

function resumenMision(m) {
  return {
    id: m.id,
    numero: m.numero,
    mision: m.mision,
    objetivo: m.objetivo,
    estado: m.estado,
    creada: m.creada,
    finalizada: m.finalizada,
    duracion_ms: m.duracion_ms,
    participantes: m.participantes,
    pasos: m.pasos.length,
    pasos_ok: m.pasos.filter((p) => p.estado === "entregado").length,
    pasos_fallo: m.pasos.filter((p) => p.estado === "fallido").length,
    costo: m.costo,
    tokens: m.tokens,
    veredicto: m.veredicto,
    origen: m.origen || null,
  };
}

function listarMisiones({ limite = 40, estado = null } = {}) {
  let arr = DB.tablas.misiones;
  if (estado) arr = arr.filter((m) => m.estado === estado);
  return arr.slice(-limite).reverse().map(resumenMision);
}

function resumenGlobal() {
  const ms = DB.tablas.misiones;
  const ok = ms.filter((m) => m.estado === "completada").length;
  const parcial = ms.filter((m) => m.estado === "parcial").length;
  const fallida = ms.filter((m) => m.estado === "fallida").length;
  const enCurso = ms.filter((m) => ["creada", "planificando", "en_curso", "consolidando"].includes(m.estado)).length;
  const terminadas = ms.filter((m) => m.finalizada && m.duracion_ms > 0);
  const media = terminadas.length
    ? Math.round(terminadas.reduce((a, m) => a + m.duracion_ms, 0) / terminadas.length)
    : 0;
  const pasosTotal = ms.reduce((a, m) => a + m.pasos.length, 0);
  const pasosOk = ms.reduce((a, m) => a + m.pasos.filter((p) => p.estado === "entregado").length, 0);
  return {
    total: ms.length,
    completadas: ok,
    parciales: parcial,
    fallidas: fallida,
    en_curso: enCurso,
    tasa_exito: ms.length ? Math.round(((ok + parcial * 0.5) / ms.length) * 100) : 0,
    duracion_media_ms: media,
    costo_total: Number(ms.reduce((a, m) => a + (m.costo || 0), 0).toFixed(6)),
    tokens_total: ms.reduce((a, m) => a + (m.tokens || 0), 0),
    pasos_total: pasosTotal,
    pasos_ok: pasosOk,
    eventos: DB.tablas.eventos.length,
  };
}

function borrarHistorial() {
  DB.tablas.misiones = [];
  DB.tablas.eventos = [];
  DB.secuencia.mision = 0;
  DB.secuencia.evento = 0;
  INDICE.clear();
  persistir();
  return true;
}

module.exports = {
  crearMision,
  obtenerMision,
  actualizarMision,
  agregarPaso,
  actualizarPaso,
  evento,
  eventosDe,
  listarMisiones,
  resumenGlobal,
  resumenMision,
  borrarHistorial,
};
