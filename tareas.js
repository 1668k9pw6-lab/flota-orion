// ===== TAREAS PROGRAMADAS =====
// Persistencia local en datos/tareas.json. Sin dependencias externas.
// Soporta intervalos, diaria, semanal, cron de 5 campos y una sola ejecución.

const fs = require("fs");
const path = require("path");

const { DATOS: DIR } = require("./rutas.js");
if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
const ARCHIVO = path.join(DIR, "tareas.json");

const BASE = () => ({ version: 1, secuencia: 0, tareas: [] });
const MODOS = ["minutos", "horas", "diaria", "semanal", "cron", "una_vez"];
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

function leer() {
  try {
    const j = JSON.parse(fs.readFileSync(ARCHIVO, "utf8"));
    if (!j || !Array.isArray(j.tareas)) return BASE();
    j.secuencia = Number(j.secuencia) || 0;
    return j;
  } catch {
    return BASE();
  }
}

let DB = leer();
const ocupadas = new Set();

function persistir() {
  const tmp = ARCHIVO + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(DB, null, 1), "utf8");
  fs.renameSync(tmp, ARCHIVO);
}

function uid() {
  DB.secuencia += 1;
  return "T" + String(DB.secuencia).padStart(4, "0");
}

function entero(v, def = 1, min = 1, max = 100000) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : def;
}

function parsearHora(v) {
  const m = String(v || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2]);
  if (h < 0 || h > 23 || mi < 0 || mi > 59) return null;
  return { h, mi };
}

function diasSemana(v) {
  if (Array.isArray(v)) return v.map(Number).filter((n) => n >= 0 && n <= 6);
  const s = String(v || "").trim().toLowerCase();
  if (!s || s === "*") return [0, 1, 2, 3, 4, 5, 6];
  return s.split(",").map((x) => {
    const t = x.trim();
    const i = DIAS.findIndex((d) => d === t || d.normalize("NFD").replace(/[\u0300-\u036f]/g, "") === t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
    return i >= 0 ? i : /^\d$/.test(t) ? Number(t) : -1;
  }).filter((n) => n >= 0 && n <= 6);
}

function camposCron(expr) {
  const partes = String(expr || "").trim().split(/\s+/);
  if (partes.length !== 5) throw new Error("cron debe tener 5 campos: minuto hora día mes día_semana");
  const limites = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 6]];
  return partes.map((p, i) => {
    const [min, max] = limites[i];
    const vals = new Set();
    for (const trozo of p.split(",")) {
      const [rango, pasoTexto] = trozo.split("/");
      const paso = pasoTexto ? entero(pasoTexto, 1, 1, max) : 1;
      let a = min, b = max;
      if (rango !== "*") {
        const guion = rango.split("-");
        if (guion.length === 2) {
          a = Number(guion[0]); b = Number(guion[1]);
        } else {
          a = b = Number(rango);
          if (!Number.isFinite(a)) throw new Error("cron inválido: " + p);
        }
      }
      if (a < min || b > max || a > b) throw new Error("cron fuera de rango: " + p);
      for (let x = a; x <= b; x += paso) vals.add(x);
    }
    return vals;
  });
}

function coincideCron(campos, fecha) {
  return campos[0].has(fecha.getMinutes()) &&
    campos[1].has(fecha.getHours()) &&
    campos[2].has(fecha.getDate()) &&
    campos[3].has(fecha.getMonth() + 1) &&
    campos[4].has(fecha.getDay());
}

function siguienteCron(expr, desde) {
  const campos = camposCron(expr);
  const d = new Date(desde.getTime());
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() + 1);
  for (let i = 0; i < 60 * 24 * 366; i++) {
    if (coincideCron(campos, d)) return d;
    d.setMinutes(d.getMinutes() + 1);
  }
  throw new Error("no se encontró próxima ejecución cron");
}

function proximaDesde(t, base = new Date()) {
  const desde = base instanceof Date ? base : new Date(base);
  if (t.modo === "minutos" || t.modo === "horas") {
    const ms = (t.modo === "minutos" ? entero(t.cada, 30, 1, 100000) : entero(t.cada, 2, 1, 100000) * 60) * 60000;
    return new Date(desde.getTime() + ms);
  }
  if (t.modo === "diaria") {
    const h = parsearHora(t.hora) || { h: 9, mi: 0 };
    const d = new Date(desde);
    d.setHours(h.h, h.mi, 0, 0);
    if (d <= desde) d.setDate(d.getDate() + 1);
    return d;
  }
  if (t.modo === "semanal") {
    const h = parsearHora(t.hora) || { h: 9, mi: 0 };
    const dias = diasSemana(t.dias);
    const d = new Date(desde);
    for (let i = 0; i <= 7; i++) {
      d.setHours(h.h, h.mi, 0, 0);
      if (dias.includes(d.getDay()) && d > desde) return d;
      d.setDate(d.getDate() + 1);
    }
    return new Date(desde.getTime() + 7 * 86400000);
  }
  if (t.modo === "cron") {
    try { return siguienteCron(t.cron, desde); } catch { return new Date(desde.getTime() + 3600000); }
  }
  if (t.modo === "una_vez") {
    const d = new Date(t.fecha);
    return Number.isFinite(d.getTime()) ? d : new Date(desde.getTime() + 3600000);
  }
  return new Date(desde.getTime() + 3600000);
}

function normalizar(body = {}, anterior = null) {
  const modo = MODOS.includes(body.modo) ? body.modo : (anterior?.modo || "minutos");
  const t = {
    id: anterior?.id || uid(),
    nombre: String(body.nombre || anterior?.nombre || "Tarea programada").trim().slice(0, 80),
    texto: String(body.texto || anterior?.texto || "").trim().slice(0, 4000),
    tipo: body.tipo === "agente" ? "agente" : (anterior?.tipo || "mision"),
    agente: String(body.agente || anterior?.agente || "ingeniero").slice(0, 40),
    modo,
    cada: entero(body.cada ?? anterior?.cada ?? (modo === "horas" ? 2 : 30), 30, 1, modo === "minutos" ? 100000 : 100000),
    hora: String(body.hora || anterior?.hora || "09:00").slice(0, 5),
    dias: body.dias !== undefined ? diasSemana(body.dias) : (anterior?.dias || [1, 2, 3, 4, 5]),
    cron: String(body.cron || anterior?.cron || "0 9 * * 1-5").slice(0, 120),
    fecha: String(body.fecha || anterior?.fecha || new Date(Date.now() + 3600000).toISOString()).slice(0, 40),
    activa: body.activa === undefined ? (anterior?.activa ?? true) : !!body.activa,
    creada: anterior?.creada || new Date().toISOString(),
    ultima: anterior?.ultima || null,
    proxima: null,
    ejecuciones: anterior?.ejecuciones || 0,
    fallos: anterior?.fallos || 0,
    ultimoEstado: anterior?.ultimoEstado || "pendiente",
    historial: anterior?.historial || [],
  };
  if (!t.texto) throw new Error("la tarea necesita una instrucción");
  if (modo === "cron") camposCron(t.cron);
  if (modo === "una_vez" && !Number.isFinite(new Date(t.fecha).getTime())) throw new Error("fecha inválida");
  t.proxima = proximaDesde(t, t.ultima ? new Date(t.ultima) : new Date()).toISOString();
  return t;
}

function crear(body) {
  const t = normalizar(body);
  DB.tareas.push(t);
  persistir();
  return resumen(t);
}

function actualizar(id, body) {
  const i = DB.tareas.findIndex((t) => t.id === id);
  if (i < 0) throw new Error("tarea no encontrada");
  const t = normalizar(body, DB.tareas[i]);
  DB.tareas[i] = t;
  persistir();
  return resumen(t);
}

function eliminar(id) {
  const n = DB.tareas.length;
  DB.tareas = DB.tareas.filter((t) => t.id !== id);
  if (DB.tareas.length === n) throw new Error("tarea no encontrada");
  ocupadas.delete(id);
  persistir();
  return true;
}

/** pausa/reanuda sin recalcular la próxima ejecución */
function alternar(id, activa) {
  const t = obtener(id);
  if (!t) throw new Error("tarea no encontrada");
  if (t.modo === "una_vez" && !t.proxima) return resumen(t);
  t.activa = activa === undefined ? !t.activa : !!activa;
  if (!t.activa) ocupadas.delete(id);
  persistir();
  return resumen(t);
}

function obtener(id) {
  return DB.tareas.find((t) => t.id === id) || null;
}

function resumen(t) {
  return {
    id: t.id, nombre: t.nombre, texto: t.texto, tipo: t.tipo, agente: t.agente,
    modo: t.modo, cada: t.cada, hora: t.hora, dias: t.dias, cron: t.cron,
    fecha: t.fecha, activa: t.activa, creada: t.creada, ultima: t.ultima,
    proxima: t.proxima, ejecuciones: t.ejecuciones, fallos: t.fallos,
    ultimoEstado: t.ultimoEstado, historial: t.historial.slice(-8),
  };
}

function listar() {
  return DB.tareas.map(resumen).sort((a, b) => String(a.proxima).localeCompare(String(b.proxima)));
}

function debidas() {
  const ahora = Date.now();
  return DB.tareas.filter((t) => {
    if (!t.activa || ocupadas.has(t.id) || !t.proxima) return false;
    return new Date(t.proxima).getTime() <= ahora;
  }).map((t) => t.id);
}

function marcarEnCurso(id) {
  if (ocupadas.has(id)) return false;
  ocupadas.add(id);
  return true;
}

function liberar(id) {
  ocupadas.delete(id);
}

function registrar(id, { estado = "completada", detalle = "", misionId = null } = {}) {
  const t = obtener(id);
  if (!t) return null;
  const ahora = new Date();
  const anterior = new Date(t.proxima || ahora);
  t.ultima = ahora.toISOString();
  t.ejecuciones += 1;
  if (!["completada", "parcial"].includes(estado)) t.fallos += 1;
  t.ultimoEstado = estado;
  t.historial.push({ t: t.ultima, estado, detalle: String(detalle || "").slice(0, 500), misionId });
  if (t.historial.length > 40) t.historial = t.historial.slice(-40);
  t.proxima = t.modo === "una_vez" ? null : proximaDesde(t, new Date(Math.max(anterior.getTime(), ahora.getTime()))).toISOString();
  if (t.modo === "una_vez") t.activa = false;
  persistir();
  return resumen(t);
}

module.exports = {
  listar, crear, actualizar, eliminar, alternar, obtener, debidas,
  marcarEnCurso, liberar, registrar, proximaDesde, camposCron,
};
