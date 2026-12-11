// ===== BASE AURORA / FLOTA ORION — CORTE TRANSVERSAL v3 =====
// Buque de la marina en corte: 3 cubiertas apiladas, mobiliario por sala,
// contornos neón, casco con quilla, cubierta abierta y hangar con rampa.
// Mantiene la API pública que consume base-ui.js.

import { pintarAvatar } from "./avatares.js";

const TW = 40;   // ancho de tile iso
const TH = 20;   // alto de tile iso
const MARGEN = 90;
const SS = 1.5;  // supermuestreo del lienzo estático (menos RAM/GPU en PC)

export const GX = 54;
export const GY = 54;

// alturas de cubierta (px de pantalla sobre el nivel del mar)
const Z_BAJA = 0;
const Z_MEDIA = 72;
const Z_ALTA = 144;
const MURO = 52;      // alto de pared
const PARAPETO = 20;  // alto del antepecho del lado cercano
const QUILLA = 110;   // profundidad del casco bajo la cubierta baja

const OX = GY * (TW / 2) + MARGEN;
const OY = MARGEN + 250;

export const W_MUNDO = (GX + GY) * (TW / 2) + MARGEN * 2;
export const H_MUNDO = (GX + GY) * (TH / 2) + 420 + MARGEN;

// ---------- cubiertas y estructura ----------
// Las tres cubiertas se reparten el casco sin huecos: cada banda empieza justo
// donde acaba la anterior, así el buque se lee como un solo cuerpo y no como
// tres bandejas flotando.
const BANDAS = [
  { id: "alta",  y0: 3,  y1: 19, z: Z_ALTA },
  { id: "media", y0: 19, y1: 37, z: Z_MEDIA },
  { id: "baja",  y0: 37, y1: 55, z: Z_BAJA },
];
const ESCALERA = { x0: 44, x1: 47, y0: 3, y1: 37 };
const PROA = { x: 1, y: 29 };
const POPA_X = 47;

// ---------- salas ----------
export const SALAS = {
  puente: {
    x: 5, y: 3, w: 12, h: 16, z: Z_ALTA, fila: 1,
    nombre: "PUENTE DE MANDO", corto: "PUENTE", tipo: "puente",
    acento: "#ffc857", suelo: "#141b24", pared: "#1d2836",
  },
  torre: {
    x: 17, y: 3, w: 8, h: 16, z: Z_ALTA, fila: 1,
    nombre: "TORRE DE VIGILANCIA", corto: "TORRE", tipo: "torre",
    acento: "#ff6b6b", suelo: "#1c1418", pared: "#2a1d22",
  },
  cubierta: {
    x: 25, y: 3, w: 19, h: 16, z: Z_ALTA, fila: 1,
    nombre: "CUBIERTA DE VUELO", corto: "CUBIERTA", tipo: "cubierta",
    acento: "#5ce1e6", suelo: "#101d24", pared: "#16262f",
  },
  radio: {
    x: 4, y: 19, w: 9, h: 18, z: Z_MEDIA, fila: 2,
    nombre: "SALA DE COMUNICACIONES", corto: "COMUNICACIONES", tipo: "radio",
    acento: "#e879f9", suelo: "#1a1224", pared: "#281a36",
  },
  boveda: {
    x: 13, y: 19, w: 9, h: 18, z: Z_MEDIA, fila: 2,
    nombre: "BÓVEDA DE DATOS", corto: "BÓVEDA", tipo: "boveda",
    acento: "#5cf5a0", suelo: "#0b1a14", pared: "#122b21",
  },
  reunion: {
    x: 22, y: 19, w: 9, h: 18, z: Z_MEDIA, fila: 2,
    nombre: "SALA DE REUNIONES", corto: "REUNIONES", tipo: "reunion",
    acento: "#4dd8ff", suelo: "#0c1822", pared: "#152a3a",
  },
  comedor: {
    x: 31, y: 19, w: 13, h: 18, z: Z_MEDIA, fila: 2,
    nombre: "COCINA Y COMEDOR", corto: "COCINA", tipo: "comedor",
    acento: "#ffe08a", suelo: "#1b1a12", pared: "#2b291d",
  },
  dormitorio: {
    x: 5, y: 37, w: 10, h: 18, z: Z_BAJA, fila: 3,
    nombre: "DORMITORIOS", corto: "DORMITORIOS", tipo: "dormitorio",
    acento: "#a5b4fc", suelo: "#111527", pared: "#1c2238",
  },
  almacen: {
    x: 15, y: 37, w: 11, h: 18, z: Z_BAJA, fila: 3,
    nombre: "MUNICIÓN Y SUMINISTROS", corto: "MUNICIÓN", tipo: "almacen",
    acento: "#ff9d5c", suelo: "#1c1611", pared: "#2c221a",
  },
  maquinas: {
    x: 26, y: 37, w: 10, h: 18, z: Z_BAJA, fila: 3,
    nombre: "SALA DE MÁQUINAS", corto: "MÁQUINAS", tipo: "maquinas",
    acento: "#ff7a45", suelo: "#1d1210", pared: "#301c17",
  },
  angar: {
    x: 36, y: 37, w: 11, h: 18, z: Z_BAJA, fila: 3,
    nombre: "HANGAR", corto: "HANGAR", tipo: "angar",
    acento: "#6cb8ff", suelo: "#0e1a26", pared: "#182c3d",
  },
};

export const DESCRIPCION = {
  puente: "Mando, navegación y toma de decisiones de misión.",
  torre: "Vigilancia, radar y control de aproximación.",
  cubierta: "Cubierta de vuelo, despliegue de drones y aire libre.",
  radio: "Comunicaciones, intercepción y contacto con el exterior.",
  boveda: "Servidores, respaldo de datos y análisis de inteligencia.",
  reunion: "Planificación de operaciones y reparto de tareas.",
  comedor: "Raciones, descanso y conversación entre turnos.",
  dormitorio: "Turnos de descanso y estado de la tripulación.",
  almacen: "Inventario, repuestos y suministros de la tripulación.",
  maquinas: "Reactor, propulsión y energía de toda la nave.",
  angar: "Hangar de naves, drones y logística de despliegue.",
};

for (const [id, s] of Object.entries(SALAS)) {
  s.id = id;
  s.cx = s.x + s.w / 2;
  s.cy = s.y + s.h / 2;
  s.techo = s.z + MURO;
}

export const PUESTOS = {
  almirante: { x: 11, y: 9, sala: "puente", cama: { x: 8, y: 40.5 } },
  hacker: { x: 17.5, y: 26, sala: "boveda", cama: { x: 12, y: 40.5 } },
  ingeniero: { x: 31, y: 46, sala: "maquinas", cama: { x: 8, y: 46 } },
  comunicaciones: { x: 8, y: 26, sala: "radio", cama: { x: 12, y: 46 } },
  navegante: { x: 40, y: 46, sala: "angar", cama: { x: 8, y: 51.5 } },
  intendencia: { x: 20.5, y: 46, sala: "almacen", cama: { x: 12, y: 51.5 } },
  vigia: { x: 21, y: 8, sala: "torre", cama: { x: 8, y: 43 } },
};

export const ASIENTOS = [
  { x: 26.5, y: 24.4 }, { x: 29.3, y: 26.2 }, { x: 29.3, y: 30.4 },
  { x: 26.5, y: 32.2 }, { x: 23.7, y: 30.4 }, { x: 23.7, y: 26.2 },
  { x: 26.5, y: 28.3 },
];

export const PUNTOS = {
  comedor: [{ x: 34, y: 23 }, { x: 40, y: 23 }, { x: 34, y: 30 }, { x: 40, y: 30 }],
  almorzar: [{ x: 34, y: 23 }, { x: 40, y: 30 }, { x: 34, y: 30 }],
  dormir: [{ x: 8, y: 40.5 }, { x: 12, y: 40.5 }, { x: 8, y: 46 }, { x: 12, y: 46 },
           { x: 8, y: 51.5 }, { x: 12, y: 51.5 }],
  cubierta: [{ x: 28, y: 7 }, { x: 32, y: 7 }, { x: 36, y: 7 }, { x: 40, y: 7 },
             { x: 28, y: 14 }, { x: 32, y: 14 }, { x: 36, y: 14 }, { x: 40, y: 14 }],
  proa: [{ x: 3, y: 24 }, { x: 3, y: 34 }],
  fumar: [{ x: 3, y: 24 }, { x: 3, y: 29 }, { x: 3, y: 34 }],
  popa: [{ x: 45.5, y: 7 }, { x: 45.5, y: 30 }, { x: 41, y: 57 }],
};

// ---------- navegación ----------
const PASO = 0.5;
const LIBRES = new Set();
const PUERTAS = [];

const ck = (x, y) => `${Math.round(x / PASO)}|${Math.round(y / PASO)}`;
const desdeK = (k) => {
  const [a, b] = k.split("|").map(Number);
  return { x: a * PASO, y: b * PASO };
};
const anadir = (x, y) => LIBRES.add(ck(Math.round(x / PASO) * PASO, Math.round(y / PASO) * PASO));

function rect(x0, y0, x1, y1) {
  for (let x = x0; x <= x1 + 1e-6; x += PASO)
    for (let y = y0; y <= y1 + 1e-6; y += PASO) anadir(x, y);
}

function puerta(sala, x, yDesde, yHasta) {
  const n = Math.max(1, Math.round(Math.abs(yHasta - yDesde) / PASO));
  const paso = (yHasta >= yDesde ? 1 : -1) * PASO;
  for (let i = 0; i <= n; i++) {
    const y = yDesde + paso * i;
    anadir(x - 0.5, y); anadir(x, y); anadir(x + 0.5, y);
  }
  PUERTAS.push({ x, y: (yDesde + yHasta) / 2, id: sala.id, color: sala.acento });
}

function construirMapa() {
  LIBRES.clear();
  PUERTAS.length = 0;

  for (const s of Object.values(SALAS)) {
    if (s.tipo === "cubierta") { rect(s.x + 0.5, s.y + 0.5, s.x + s.w - 0.5, s.y + s.h - 0.5); continue; }
    rect(s.x + 0.6, s.y + 0.6, s.x + s.w - 0.6, s.y + s.h - 0.6);
  }

  // hueco de escaleras: comunica las tres cubiertas
  rect(ESCALERA.x0 + 0.4, ESCALERA.y0 + 0.4, ESCALERA.x1 - 0.4, ESCALERA.y1 - 0.4);
  // pasarela de proa
  rect(2, 22, 4.6, 36);

  // puertas: cada sala abre al pasillo vertical o a la sala vecina
  for (const s of Object.values(SALAS)) {
    if (s.tipo === "cubierta") continue;
    puerta(s, s.x + s.w - 0.6, s.cy - 1.4, s.cy + 1.4);
    puerta(s, s.cx, s.y + s.h - 0.6, s.y + s.h + 1.2);
  }
}
construirMapa();

function celdaCercana(x, y) {
  const bx = Math.round(x / PASO) * PASO;
  const by = Math.round(y / PASO) * PASO;
  if (LIBRES.has(ck(bx, by))) return { x: bx, y: by };
  for (let r = 1; r <= 18; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const cx = bx + dx * PASO, cy = by + dy * PASO;
        if (LIBRES.has(ck(cx, cy))) return { x: cx, y: cy };
      }
    }
  }
  return null;
}

const heur = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function buscarRuta(x0, y0, x1, y1) {
  const ini = celdaCercana(x0, y0);
  const fin = celdaCercana(x1, y1);
  if (!ini || !fin) return [{ x: x1, y: y1 }];
  const k0 = ck(ini.x, ini.y), k1 = ck(fin.x, fin.y);
  if (k0 === k1) return [{ x: x1, y: y1 }];

  const abiertos = [{ x: ini.x, y: ini.y, g: 0, f: heur(ini, fin), k: k0 }];
  const came = new Map();
  const gScore = new Map([[k0, 0]]);
  const cerrados = new Set();
  let pasos = 0, exito = false;

  while (abiertos.length && pasos++ < 40000) {
    let mejor = 0;
    for (let i = 1; i < abiertos.length; i++) if (abiertos[i].f < abiertos[mejor].f) mejor = i;
    const act = abiertos.splice(mejor, 1)[0];
    if (act.k === k1) { exito = true; break; }
    if (cerrados.has(act.k)) continue;
    cerrados.add(act.k);

    for (const [dx, dy] of [[PASO, 0], [-PASO, 0], [0, PASO], [0, -PASO]]) {
      const nx = act.x + dx, ny = act.y + dy, nk = ck(nx, ny);
      if (!LIBRES.has(nk) || cerrados.has(nk)) continue;
      const ng = act.g + PASO;
      if (gScore.has(nk) && gScore.get(nk) <= ng) continue;
      gScore.set(nk, ng);
      came.set(nk, act.k);
      abiertos.push({ x: nx, y: ny, g: ng, f: ng + heur({ x: nx, y: ny }, fin), k: nk });
    }
  }

  if (!exito) return [{ x: x1, y: y1 }];
  const cadena = [];
  let k = k1;
  while (k && k !== k0) { cadena.push(desdeK(k)); k = came.get(k); }
  cadena.reverse();

  const simple = [];
  for (let i = 0; i < cadena.length; i++) {
    const p = cadena[i];
    if (i > 0 && i < cadena.length - 1) {
      const a = cadena[i - 1], b = cadena[i + 1];
      if ((Math.abs(a.x - p.x) < 0.01 && Math.abs(p.x - b.x) < 0.01) ||
          (Math.abs(a.y - p.y) < 0.01 && Math.abs(p.y - b.y) < 0.01)) continue;
    }
    simple.push(p);
  }
  simple.push({ x: x1, y: y1 });
  return simple;
}

/** elevación del piso según la posición (para que el agente suba y baje de cubierta) */
export function zEn(x, y) {
  for (const s of Object.values(SALAS)) {
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return s.z;
  }
  for (const b of BANDAS) if (y >= b.y0 && y <= b.y1) return b.z;
  return Z_BAJA;
}

// ---------- color ----------
function hex(c) {
  const n = parseInt(String(c).replace("#", "").slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba(c, a) {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}
function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`;
}
const claro = (c, t) => mix(c, "#ffffff", t);
const oscuro = (c, t) => mix(c, "#000000", t);

function dentroPoligono(x, y, pts) {
  let dentro = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

// silueta del casco (planta): proa en punta a la izquierda, popa recta a la derecha
const CASCO_PLANTA = [
  { x: 1, y: 29 }, { x: 5, y: 19 }, { x: 5, y: 3 }, { x: 47, y: 3 },
  { x: 47, y: 55 }, { x: 5, y: 55 }, { x: 5, y: 39 },
];

export class Base {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.zoom = 1;
    this.zoomMin = 0.12;
    this.camX = 0; this.camY = 0;
    this.camTX = 0; this.camTY = 0; this.zoomT = 1;
    this.t = 0;
    this.dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.velocidad = 1;
    this.panelAbierto = false;
    this.noche = false;
    this.lluvia = false;
    this.hover = null;
    this.salaSel = null;
    this.entidades = [];
    this.enlaces = [];
    this.efectos = [];
    this.particulas = [];
    this.chispas = [];
    this.radar = 0;
    this._etiquetas = [];
    this.entrega = null;      // sobre misión en camino
    this.salaAlarma = null;   // luz roja temporal en una sala
    this._enfocoHasta = 0;    // la cámara vuelve sola al terminar el enfoque

    this.estatico = document.createElement("canvas");
    this.estatico.width = Math.ceil(W_MUNDO * SS);
    this.estatico.height = Math.ceil(H_MUNDO * SS);
    this.est = this.estatico.getContext("2d");

    this.estrellas = Array.from({ length: 140 }, () => ({
      x: Math.random(), y: Math.random(),
      r: 0.4 + Math.random() * 1.3,
      a: 0.18 + Math.random() * 0.6,
      f: 0.6 + Math.random() * 2.2,
    }));

    this.redimensionar();
    window.addEventListener("resize", () => this.redimensionar());
    // el lienzo cambia de caja cuando la interfaz termina de montarse (sobre todo
    // en el móvil): reencuadrar en cada cambio real de tamaño, no solo al cargar
    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(() => this.redimensionar());
      this._ro.observe(this.cv);
    }
    this.construirEfectos();
    this.renderEstatico();
    this.encajar();
    this.camTX = this.camX; this.camTY = this.camY; this.zoomT = this.zoom;
  }

  // ---------- cámara ----------
  redimensionar() {
    const r = this.cv.getBoundingClientRect();
    // el lienzo nunca puede ser mayor que la ventana: si la interfaz aún no
    // se acomodó, getBoundingClientRect devuelve de más y el buque sale cortado
    const vw = window.innerWidth || r.width;
    const vh = window.innerHeight || r.height;
    this.W = Math.max(320, Math.min(r.width || vw, vw));
    this.H = Math.max(280, Math.min(r.height || vh, vh));
    this.cv.width = Math.floor(this.W * this.dpr);
    this.cv.height = Math.floor(this.H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // el fondo y el viñetado son estáticos: se calculan una vez por resize
    // en vez de crear tres degradados radiales en cada frame (ahorro en PC).
    this.prepararCapas();
    if (this.zoom) this.encajar(true);
  }

  prepararCapas() {
    const fondo = document.createElement("canvas");
    fondo.width = Math.max(1, Math.floor(this.W));
    fondo.height = Math.max(1, Math.floor(this.H));
    const c = fondo.getContext("2d");
    const g = c.createLinearGradient(0, 0, 0, this.H);
    g.addColorStop(0, "#060a18"); g.addColorStop(0.45, "#081324"); g.addColorStop(1, "#03060e");
    c.fillStyle = g; c.fillRect(0, 0, this.W, this.H);
    const neb = c.createRadialGradient(this.W * 0.22, this.H * 0.18, 10, this.W * 0.22, this.H * 0.18, this.H * 0.9);
    neb.addColorStop(0, "rgba(50,90,180,.16)"); neb.addColorStop(1, "rgba(50,90,180,0)");
    c.fillStyle = neb; c.fillRect(0, 0, this.W, this.H);
    const neb2 = c.createRadialGradient(this.W * 0.85, this.H * 0.8, 10, this.W * 0.85, this.H * 0.8, this.H * 0.7);
    neb2.addColorStop(0, "rgba(20,120,140,.12)"); neb2.addColorStop(1, "rgba(20,120,140,0)");
    c.fillStyle = neb2; c.fillRect(0, 0, this.W, this.H);
    this._fondo = fondo;

    const vig = document.createElement("canvas");
    vig.width = fondo.width; vig.height = fondo.height;
    const v = vig.getContext("2d");
    const vg = v.createRadialGradient(this.W / 2, this.H / 2, this.H * 0.36, this.W / 2, this.H / 2, this.H * 1.05);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.24)");
    v.fillStyle = vg; v.fillRect(0, 0, this.W, this.H);
    this._vineta = vig;
  }

  encajar(snap = false) {
    const margenDer = this.W > 900 && this.panelAbierto ? 300 : 0;
    const margenIzq = this.W > 900 ? 118 : 44;
    const areaX = margenIzq;
    const areaW = Math.max(140, this.W - margenDer - margenIzq);
    const areaH = Math.max(140, this.H - (this.W > 700 ? 88 : 128));

    // caja fija del contenido en coordenadas de pantalla del mundo.
    // Constantes y no calculadas: así el encuadre no depende de qué polígono
    // se recorra, y el móvil no arranca cortando el buque.
    const x0 = 160, x1 = 2070;
    const y0 = 210, y1 = 1490;

    const z = Math.min(areaW / (x1 - x0), areaH / (y1 - y0)) * 0.94;
    this.zoomMin = Math.max(0.12, z * 0.82);
    this.zoomT = Math.max(this.zoomMin, Math.min(3.2, z));
    this.camTX = areaX + areaW / 2 - ((x0 + x1) / 2) * this.zoomT;
    this.camTY = areaH / 2 - ((y0 + y1) / 2) * this.zoomT;
    this.limitarCam();
    this._wEncajada = this.W;
    this._hEncajada = this.H;
    if (snap) { this.zoom = this.zoomT; this.camX = this.camTX; this.camY = this.camTY; }
  }

  setLluvia(on) { this.lluvia = !!on; }
  centrarSala(id) {
    const s = SALAS[id];
    if (!s) return;
    this.zoomT = Math.max(this.zoomT, 1.15);
    const p = this.proyectar(s.cx, s.cy, s.z + MURO / 2);
    this.camTX = this.W / 2 - p.x * this.zoomT;
    this.camTY = this.H / 2 - p.y * this.zoomT;
    this.limitarCam();
  }
  centrarAgente(id) {
    const e = this.entidades.find((x) => x.id === id);
    if (!e) return;
    this.zoomT = Math.max(this.zoomT, 1.35);
    const p = this.proyectar(e.gx, e.gy, e.z || 0);
    this.camTX = this.W / 2 - p.x * this.zoomT;
    this.camTY = this.H / 2 - p.y * this.zoomT;
    this.limitarCam();
  }
  setPanel(on) {
    if (this.panelAbierto === !!on) return;
    this.panelAbierto = !!on;
    this.encajar();
  }
  // La caja del contenido en coordenadas de mundo. Se usa para que la cámara
  // nunca se salga y el buque no "desaparezca" al arrastrar o hacer zoom.
  limitarCam() {
    const x0 = 160, x1 = 2070, y0 = 210, y1 = 1490;
    const pad = 60;
    const z = this.zoomT;
    const bw = (x1 - x0) * z, bh = (y1 - y0) * z;
    const minX = bw + pad * 2 <= this.W ? this.W / 2 - (x0 + x1) * z / 2 : this.W - x1 * z - pad;
    const maxX = bw + pad * 2 <= this.W ? minX : -x0 * z + pad;
    const minY = bh + pad * 2 <= this.H ? this.H / 2 - (y0 + y1) * z / 2 : this.H - y1 * z - pad;
    const maxY = bh + pad * 2 <= this.H ? minY : -y0 * z + pad;
    this.camTX = Math.max(minX, Math.min(maxX, this.camTX));
    this.camTY = Math.max(minY, Math.min(maxY, this.camTY));
  }
  /** Zoom suave alrededor de un punto de pantalla (cursor o pellizco). */
  zoomEn(factor, sx = this.W / 2, sy = this.H / 2) {
    const z0 = this.zoomT;
    const z1 = Math.max(this.zoomMin, Math.min(2.6, z0 * Math.max(0.78, Math.min(1.28, factor))));
    if (Math.abs(z1 - z0) < 0.0001) return;
    const wx = (sx - this.camTX) / z0;
    const wy = (sy - this.camTY) / z0;
    this.zoomT = z1;
    this.camTX = sx - wx * z1;
    this.camTY = sy - wy * z1;
    this.limitarCam();
  }
  zoomIn() { this.zoomEn(1.18); }
  zoomOut() { this.zoomEn(1 / 1.18); }
  pan(dx, dy) {
    // el arrastre es 1:1 pero con inercia suave; se limita a la caja del buque
    this.camTX += dx;
    this.camTY += dy;
    this.limitarCam();
    this.camX = this.camTX;
    this.camY = this.camTY;
  }
  centrar() { this.encajar(); this.limitarCam(); }

  /** Enfoca automáticamente a un grupo de entidades y vuelve al encuadre al terminar. */
  enfocar(ids, ms = 5000) {
    const pts = ids
      .map((id) => this.entidades.find((e) => e.id === id))
      .filter(Boolean)
      .map((e) => this.proyectar(e.gx, e.gy, e.z || 0));
    if (!pts.length) return;
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const margenX = 190, margenY = 210;
    const z = Math.max(this.zoomMin, Math.min(1.85,
      Math.min((this.W - 70) / (maxX - minX + margenX * 2), (this.H - 170) / (maxY - minY + margenY * 2))
    ));
    this.zoomT = z;
    this.camTX = this.W / 2 - ((minX + maxX) / 2) * z;
    this.camTY = this.H / 2 - ((minY + maxY) / 2) * z;
    this.limitarCam();
    this._enfocoHasta = this.t + ms;
  }

  /** Enciende la luz roja de una sala durante un rato. */
  alarmaSala(id, ms = 6000) {
    this.salaAlarma = { id, hasta: this.t + ms, inicio: this.t };
  }

  /** El sobre viaja de quien entrega a quien recibe. */
  entregarSobre(de, a, ms = 6500) {
    this.entrega = { de, a, inicio: this.t, hasta: this.t + ms };
    this.alarmaSala("reunion", ms + 1600);
  }

  proyectar(gx, gy, gz = 0) {
    return { x: OX + (gx - gy) * (TW / 2), y: OY + (gx + gy) * (TH / 2) - gz };
  }
  inversa(sx, sy) {
    const x = (sx - this.camX) / this.zoom;
    const y = (sy - this.camY) / this.zoom;
    return {
      x: ((x - OX) / (TW / 2) + (y - OY) / (TH / 2)) / 2,
      y: ((y - OY) / (TH / 2) - (x - OX) / (TW / 2)) / 2,
    };
  }

  // ---------- primitivas ----------
  poly(pts, color, ctx = this.est) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  linea(a, b, color, w = 1, ctx = this.est) {
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  }
  /** prisma isométrico: cara superior, cara +x (sombra) y cara +y (media) */
  caja(gx, gy, gz, w, d, h, cols, ctx = this.est, opts = {}) {
    const t = this.proyectar(gx, gy, gz + h);
    const t1 = this.proyectar(gx + w, gy, gz + h);
    const t2 = this.proyectar(gx + w, gy + d, gz + h);
    const t3 = this.proyectar(gx, gy + d, gz + h);
    const b2 = this.proyectar(gx + w, gy + d, gz);
    const b3 = this.proyectar(gx, gy + d, gz);
    const b1 = this.proyectar(gx + w, gy, gz);
    this.poly([t, t1, t2, t3], cols.top, ctx);
    this.poly([t1, t2, b2, b1], cols.right || oscuro(cols.top, 0.35), ctx);
    this.poly([t3, t2, b2, b3], cols.left || oscuro(cols.top, 0.18), ctx);
    if (opts.borde) {
      this.linea(t, t1, opts.borde, 1, ctx);
      this.linea(t1, t2, opts.borde, 1, ctx);
      this.linea(t2, t3, opts.borde, 1, ctx);
      this.linea(t3, t, opts.borde, 1, ctx);
    }
  }
  /** panel vertical apoyado en el eje x (muro frontal/trasero) */
  panelX(gx, gy, gz, w, h, color, ctx = this.est) {
    this.poly([
      this.proyectar(gx, gy, gz + h), this.proyectar(gx + w, gy, gz + h),
      this.proyectar(gx + w, gy, gz), this.proyectar(gx, gy, gz),
    ], color, ctx);
  }
  panelY(gx, gy, gz, d, h, color, ctx = this.est) {
    this.poly([
      this.proyectar(gx, gy, gz + h), this.proyectar(gx, gy + d, gz + h),
      this.proyectar(gx, gy + d, gz), this.proyectar(gx, gy, gz),
    ], color, ctx);
  }
  /** rectángulo plano en el piso de una sala */
  placa(gx, gy, gz, w, d, color, ctx = this.est) {
    this.poly([
      this.proyectar(gx, gy, gz), this.proyectar(gx + w, gy, gz),
      this.proyectar(gx + w, gy + d, gz), this.proyectar(gx, gy + d, gz),
    ], color, ctx);
  }

  // ---------- efectos ----------
  construirEfectos() {
    this.efectos = [];
    for (const s of Object.values(SALAS)) {
      this.efectos.push({ tipo: "lampara", x: s.cx, y: s.cy, z: s.z + MURO - 6, color: s.acento, sala: s.id });
    }
    this.efectos.push({ tipo: "baliza", x: 2.4, y: 26, z: Z_MEDIA + MURO, color: "#ff5b5b" });
    this.efectos.push({ tipo: "baliza", x: 46.6, y: 5, z: Z_ALTA + MURO, color: "#5bff9d" });
  }

  // ---------- composición estática ----------
  renderEstatico() {
    const ctx = this.est;
    ctx.setTransform(SS, 0, 0, SS, 0, 0);
    ctx.clearRect(0, 0, W_MUNDO, H_MUNDO);

    this.dibujarAgua(ctx);
    this.dibujarPlanoCorte(ctx);
    this.dibujarCasco(ctx);
    this.dibujarProa(ctx);
    this.dibujarFaldones(ctx);
    this.dibujarLosas(ctx);
    this.dibujarCorredores(ctx);
    this.dibujarEscalera(ctx);

    const orden = Object.values(SALAS).sort((a, b) => (a.cy - b.cy) || (a.cx - b.cx));
    for (const s of orden) this.dibujarSala(s, ctx);

    this.dibujarContorno(ctx);
    this.dibujarRampa(ctx);
  }

  /** losa estructural de cada cubierta: le da cuerpo al corte */
  dibujarLosas(ctx) {
    const losas = [
      { x0: 5, x1: 47, y0: 37, y1: 55, z: Z_BAJA, canto: 20 },
      { x0: 4, x1: 47, y0: 19, y1: 37, z: Z_MEDIA, canto: 18 },
      { x0: 5, x1: 47, y0: 3, y1: 19, z: Z_ALTA, canto: 18 },
    ];
    for (const l of losas) {
      const { x0, x1, y0, y1, z, canto } = l;
      // cara superior
      this.placa(x0, y0, z, x1 - x0, y1 - y0, "#101d28", ctx);
      // canto cercano (y = y1)
      const a = this.proyectar(x0, y1, z);
      const b = this.proyectar(x1, y1, z);
      const c = this.proyectar(x1, y1, z - canto);
      const d = this.proyectar(x0, y1, z - canto);
      const g = ctx.createLinearGradient(0, a.y, 0, d.y);
      g.addColorStop(0, "#16303f");
      g.addColorStop(0.35, "#0c1a24");
      g.addColorStop(1, "#060e15");
      this.poly([a, b, c, d], g, ctx);
      this.linea(a, b, "rgba(120,225,255,.55)", 1.8, ctx);
      // canto lateral derecho (x = x1)
      const e = this.proyectar(x1, y0, z);
      const f = this.proyectar(x1, y0, z - canto);
      this.poly([b, e, f, c], "#0a151e", ctx);
      // remaches del canto
      for (let x = x0 + 1; x < x1; x += 2) {
        const p = this.proyectar(x, y1, z - canto * 0.45);
        ctx.fillStyle = "rgba(110,200,235,.20)";
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
    }
  }

  /** resplandor del agua bajo el casco: le da asiento al buque */
  dibujarAgua(ctx) {
    const z = Z_BAJA - QUILLA - 10;
    const c = this.proyectar(26, 30, z);
    const g = ctx.createRadialGradient(c.x, c.y, 30, c.x, c.y, 620);
    g.addColorStop(0, "rgba(60,215,235,.26)");
    g.addColorStop(0.35, "rgba(35,150,190,.14)");
    g.addColorStop(0.7, "rgba(20,80,120,.06)");
    g.addColorStop(1, "rgba(10,40,70,0)");
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 660, 250, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // estelas y reflejos: solo bajo el casco (si se dejan sueltas cruzan la base)
    for (let k = 0; k < 14; k++) {
      const gy = 8 + k * 3.1;
      const x0 = 9 + (k % 4) * 1.4;
      const x1 = 42 - ((k + 3) % 5) * 2.0;
      const p1 = this.proyectar(x0, gy, z + 1);
      const p2 = this.proyectar(x1, gy, z + 1);
      this.linea(p1, p2, `rgba(90,225,245,${0.025 + (k % 3) * 0.015})`, 2, ctx);
    }

    // brillo justo bajo la quilla (tenue: el casco debe cerrar la silueta)
    const q = this.proyectar(26, 30, Z_BAJA - QUILLA + 2);
    const g2 = ctx.createRadialGradient(q.x, q.y, 8, q.x, q.y, 240);
    g2.addColorStop(0, "rgba(140,250,255,.10)");
    g2.addColorStop(1, "rgba(60,200,225,0)");
    ctx.save();
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.ellipse(q.x, q.y, 260, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** plano de corte: la cara oscura del buque detrás de todo */
  dibujarPlanoCorte(ctx) {
    const a = this.proyectar(5, 3, Z_ALTA + MURO);
    const b = this.proyectar(47, 3, Z_ALTA + MURO);
    const c = this.proyectar(47, 3, Z_BAJA - 14);
    const d = this.proyectar(5, 3, Z_BAJA - 14);
    this.poly([a, b, c, d], "#08121b", ctx);
    // veta metálica
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath(); ctx.clip();
    for (let i = 0; i < 34; i++) {
      const x = 5 + i * 1.3;
      const p1 = this.proyectar(x, 3, Z_ALTA + MURO);
      const p2 = this.proyectar(x, 3, Z_BAJA - 14);
      ctx.strokeStyle = i % 4 === 0 ? "rgba(90,180,215,.07)" : "rgba(90,180,215,.03)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
    ctx.restore();
  }

  dibujarCasco(ctx) {
    const arriba = CASCO_PLANTA.map((p) => this.proyectar(p.x, p.y, Z_BAJA - 4));
    const abajo = CASCO_PLANTA.map((p) => this.proyectar(p.x, p.y, Z_BAJA - QUILLA));

    // carena: sólo las caras que miran a cámara
    for (let i = 0; i < CASCO_PLANTA.length; i++) {
      const j = (i + 1) % CASCO_PLANTA.length;
      const p = CASCO_PLANTA[i], q = CASCO_PLANTA[j];
      const nx = q.y - p.y, ny = -(q.x - p.x);
      if (nx + ny <= 0) continue; // cara trasera
      const q4 = [arriba[i], arriba[j], abajo[j], abajo[i]];
      const g = ctx.createLinearGradient(0, arriba[i].y, 0, abajo[i].y);
      g.addColorStop(0, "#20415a");
      g.addColorStop(0.45, "#132f42");
      g.addColorStop(1, "#061420");
      this.poly(q4, g, ctx);
      this.linea(arriba[i], arriba[j], "rgba(140,240,255,.85)", 2.4, ctx);

      // tracas del casco: las planchas horizontales que lo hacen leer como metal
      for (let k = 1; k <= 4; k++) {
        const t = k / 5;
        const za = Z_BAJA - 4 - (QUILLA - 4) * t;
        const pa = this.proyectar(p.x, p.y, za);
        const pb = this.proyectar(q.x, q.y, za);
        this.linea(pa, pb, "rgba(110,200,235,.16)", 1, ctx);
      }
    }

    // quilla luminosa
    const q = abajo.map((p) => ({ x: p.x, y: p.y }));
    ctx.save();
    ctx.strokeStyle = "rgba(110,235,255,.42)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath(); ctx.stroke();
    ctx.restore();
  }

  dibujarCorredores(ctx) {
    // pasarela de proa: el corredor que recorre el espolón
    this.placa(2, 22, Z_MEDIA, 2.6, 14, "#0d1a24", ctx);
    for (let y = 23; y < 36; y += 2.2) {
      const p = this.proyectar(3.3, y, Z_MEDIA + 0.4);
      ctx.fillStyle = "rgba(110,235,250,.42)";
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    // franja luminosa que marca cada cubierta por dentro
    for (const b of BANDAS) {
      const y = b.y1 - 0.5;
      this.linea(this.proyectar(5, y, b.z + 0.5), this.proyectar(44, y, b.z + 0.5),
        "rgba(90,200,230,.18)", 1.2, ctx);
    }
  }

  dibujarEscalera(ctx) {
    const { x0, x1, y0, y1 } = ESCALERA;
    // descansillos de las cubiertas alta y media
    for (const b of BANDAS.slice(0, 2)) {
      this.placa(x0, y0, b.z, x1 - x0, y1 - y0, "#0b1620", ctx);
      this.linea(this.proyectar(x0, y0, b.z + 0.4), this.proyectar(x1, y0, b.z + 0.4),
        "rgba(110,200,235,.22)", 1, ctx);
    }
    // montantes y peldaños entre cubiertas
    for (const [z0, z1] of [[Z_MEDIA, Z_ALTA]]) {
      for (const gx of [x0 + 0.3, x1 - 0.3]) {
        this.linea(this.proyectar(gx, y0 + 0.5, z0), this.proyectar(gx, y0 + 0.5, z1), "rgba(120,210,240,.30)", 2, ctx);
        this.linea(this.proyectar(gx, y1 - 0.5, z0), this.proyectar(gx, y1 - 0.5, z1), "rgba(120,210,240,.18)", 1.6, ctx);
      }
      for (let z = z0 + 7; z < z1; z += 8) {
        this.linea(this.proyectar(x0 + 0.25, y0 + 0.5, z), this.proyectar(x1 - 0.25, y0 + 0.5, z), "rgba(110,200,235,.30)", 1.2, ctx);
      }
      const r1 = this.proyectar(x0 + 0.3, y1 - 0.4, z1);
      const r2 = this.proyectar(x0 + 0.3, y0 + 0.5, z1);
      this.linea(r1, r2, "rgba(150,240,255,.45)", 1.6, ctx);
    }
    // tramo que baja de la cubierta media al hangar
    for (let i = 0; i < 7; i++) {
      const t = i / 7;
      const y = y1 + t * 3.4, z = Z_MEDIA * (1 - t) - 6 * t;
      this.placa(x0 + 0.3, y, z, x1 - x0 - 0.6, 0.55, "rgba(90,170,205,.30)", ctx);
      this.linea(this.proyectar(x0 + 0.3, y, z + 0.4), this.proyectar(x1 - 0.3, y, z + 0.4), "rgba(150,240,255,.30)", 1.2, ctx);
    }
  }

  // ---------- una sala ----------
  dibujarSala(s, ctx) {
    const { x, y, w, h, z, acento } = s;
    const abierta = s.tipo === "cubierta";

    // foso / sombra bajo la sala
    this.placa(x, y, z - 2, w, h, "rgba(0,0,0,.55)", ctx);

    // piso
    const p0 = this.proyectar(x, y, z);
    const p1 = this.proyectar(x + w, y, z);
    const p2 = this.proyectar(x + w, y + h, z);
    const p3 = this.proyectar(x, y + h, z);
    const g = ctx.createLinearGradient(p0.x, p0.y, p2.x, p2.y);
    g.addColorStop(0, mix(acento, "#0a1220", 0.24));
    g.addColorStop(0.55, mix(acento, "#070c16", 0.42));
    g.addColorStop(1, mix(acento, "#05080f", 0.64));
    this.poly([p0, p1, p2, p3], g, ctx);

    // halo interior
    const hc = this.proyectar(s.cx, s.cy, z + 1);
    const hg = ctx.createRadialGradient(hc.x, hc.y, 2, hc.x, hc.y, (w + h) * 7);
    hg.addColorStop(0, rgba(acento, 0.34));
    hg.addColorStop(1, rgba(acento, 0));
    this.poly([p0, p1, p2, p3], hg, ctx);

    // rejilla del piso
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
    ctx.closePath(); ctx.clip();
    ctx.strokeStyle = rgba(acento, 0.09);
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(x); gx < x + w; gx++) {
      const a = this.proyectar(gx, y, z + 0.3);
      const b = this.proyectar(gx, y + h, z + 0.3);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (let gy = Math.ceil(y); gy < y + h; gy++) {
      const a = this.proyectar(x, gy, z + 0.3);
      const b = this.proyectar(x + w, gy, z + 0.3);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();

    // muros gruesos: la cara superior es lo que hace que se lea como corte
    if (!abierta) {
      const T = 1.25;
      const top = mix("#6d8ea6", acento, 0.34);
      const cols = { top, left: oscuro(top, 0.42), right: oscuro(top, 0.24) };

      this.caja(x, y, z, w, T, MURO, cols, ctx);
      this.caja(x, y + T, z, T, h - T, MURO, cols, ctx);

      ctx.save();
      ctx.shadowColor = rgba(acento, 0.85);
      ctx.shadowBlur = 7;
      this.linea(this.proyectar(x, y, z + MURO), this.proyectar(x + w, y, z + MURO), rgba(acento, 0.95), 2.2, ctx);
      this.linea(this.proyectar(x, y, z + MURO), this.proyectar(x, y + h, z + MURO), rgba(acento, 0.75), 2, ctx);
      ctx.restore();

      for (let gx = Math.ceil(x) + 1; gx < x + w; gx += 1.6) {
        const a = this.proyectar(gx, y, z + MURO);
        const b = this.proyectar(gx, y + T, z + MURO);
        this.linea(a, b, "rgba(0,0,0,.35)", 1, ctx);
      }

      const topP = mix("#5b7688", acento, 0.22);
      const colsP = { top: topP, left: oscuro(topP, 0.46), right: oscuro(topP, 0.3) };
      this.caja(x, y + h - T, z, w, T, PARAPETO, colsP, ctx);
      this.caja(x + w - T, y + T, z, T, h - 2 * T, PARAPETO, colsP, ctx);
      this.linea(this.proyectar(x, y + h, z + PARAPETO), this.proyectar(x + w, y + h, z + PARAPETO), rgba(acento, 0.55), 1.6, ctx);
      this.linea(this.proyectar(x + w, y + T, z + PARAPETO), this.proyectar(x + w, y + h, z + PARAPETO), rgba(acento, 0.4), 1.4, ctx);

      // vanos: el hueco iluminado que conecta la sala con la vecina
      const vano = (px, py, ww, dd, plano) => {
        const A = plano === "x"
          ? [this.proyectar(px, py, z + 2), this.proyectar(px + ww, py, z + 2),
             this.proyectar(px + ww, py, z + 33), this.proyectar(px, py, z + 33)]
          : [this.proyectar(px, py, z + 2), this.proyectar(px, py + dd, z + 2),
             this.proyectar(px, py + dd, z + 33), this.proyectar(px, py, z + 33)];
        const gv = ctx.createLinearGradient(A[0].x, A[0].y, A[2].x, A[2].y);
        gv.addColorStop(0, "rgba(4,10,16,.96)");
        gv.addColorStop(1, rgba(acento, 0.30));
        this.poly(A, gv, ctx);
        for (let i = 0; i < 4; i++) this.linea(A[i], A[(i + 1) % 4], rgba(acento, 0.7), 1.2, ctx);
      };
      vano(s.cx - 1.1, y + T, 2.2, 0, "x");
      vano(x + T, s.cy - 1.1, 0, 2.2, "y");
    } else {
      // cubierta abierta: sólo el trancanil bajo que la delimita
      const T = 0.8, H = 13;
      const bt = mix("#2c4658", acento, 0.22);
      const bc = { top: bt, left: oscuro(bt, 0.5), right: oscuro(bt, 0.34) };
      this.caja(x, y, z, w, T, H, bc, ctx, { borde: rgba(acento, 0.35) });
      this.caja(x, y + h - T, z, w, T, H, bc, ctx, { borde: rgba(acento, 0.25) });
      this.caja(x + w - T, y + T, z, T, h - 2 * T, H, bc, ctx, { borde: rgba(acento, 0.25) });
    }

    // mobiliario — se dibuja ampliado respecto al centro de la sala para que
    // se lea a la escala final del encuadre (si no, queda como motas de color)
    const fn = this["sala_" + s.tipo];
    const k = abierta ? 1.5 : 1.42;
    const proyOriginal = this.proyectar;
    this.proyectar = (gx, gy, gz = 0) =>
      proyOriginal.call(this,
        s.cx + (gx - s.cx) * k,
        s.cy + (gy - s.cy) * k,
        s.z + (gz - s.z) * k);
    try {
      if (fn) fn.call(this, s, ctx);
      this.detalle(s, ctx);
    } finally {
      this.proyectar = proyOriginal;
    }

    // contorno neón: aristas superiores
    ctx.save();
    ctx.shadowColor = rgba(acento, 0.55);
    ctx.shadowBlur = 7;
    const t0 = this.proyectar(x, y, z + MURO);
    const t1 = this.proyectar(x + w, y, z + MURO);
    const t2 = this.proyectar(x + w, y + h, z + MURO);
    const t3 = this.proyectar(x, y + h, z + MURO);
    const alto = abierta ? 3 : MURO;
    const q0 = this.proyectar(x, y, z + alto);
    const q1 = this.proyectar(x + w, y, z + alto);
    const q2 = this.proyectar(x + w, y + h, z + alto);
    const q3 = this.proyectar(x, y + h, z + alto);
    const pts = abierta ? [q0, q1, q2, q3] : [t0, t1, t2, t3];
    ctx.strokeStyle = rgba(acento, abierta ? 0.55 : 0.9);
    ctx.lineWidth = abierta ? 1.6 : 2;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath(); ctx.stroke();
    ctx.restore();

    // postes de esquina
    if (!abierta) {
      for (const [gx, gy] of [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) {
        this.linea(this.proyectar(gx, gy, z), this.proyectar(gx, gy, z + MURO), rgba(acento, 0.32), 1.4, ctx);
      }
    }

    // puerta marcada en el piso
    for (const pu of PUERTAS.filter((p) => p.id === s.id)) {
      const a = this.proyectar(pu.x - 0.9, pu.y, z + 0.6);
      const b = this.proyectar(pu.x + 0.9, pu.y, z + 0.6);
      this.linea(a, b, rgba(acento, 0.75), 3, ctx);
    }

    // selección
    if (this.salaSel === s.id) {
      const pulso = 0.45 + 0.45 * Math.sin(this.t * 3.2);
      ctx.save();
      ctx.strokeStyle = rgba(acento, 0.35 + 0.5 * pulso);
      ctx.lineWidth = 1.6;
      ctx.shadowColor = rgba(acento, 0.85);
      ctx.shadowBlur = 8 + 10 * pulso;
      ctx.beginPath();
      [p0, p1, p2, p3].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath(); ctx.stroke();
      ctx.restore();
    }
  }

  /** espolón de proa: la cuña que le da lectura de buque */
  dibujarProa(ctx) {
    const zb = Z_MEDIA + MURO;      // borde superior
    const zi = Z_BAJA - 34;         // base
    const punta = PROA;
    const a = { x: 5, y: 19 }, b = { x: 5, y: 39 };

    const P = (p, z) => this.proyectar(p.x, p.y, z);
    // cara superior
    this.poly([P(punta, zb), P(a, zb), P(b, zb)], "#16303f", ctx);
    // cara hacia +y (la que ve la cámara)
    this.poly([P(a, zb), P(b, zb), P(b, zi), P(a, zi)], "#0e1e2a", ctx);
    // quilla de proa
    this.poly([P(punta, zb), P(a, zb), P(a, zi), P(punta, zi)], "#0a1620", ctx);

    ctx.save();
    ctx.shadowColor = "rgba(120,240,255,.7)";
    ctx.shadowBlur = 10;
    ctx.strokeStyle = "rgba(150,245,255,.85)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const pts = [P(punta, zb), P(a, zb), P(b, zb)];
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(P(punta, zb).x, P(punta, zb).y);
    ctx.lineTo(P(punta, zi).x, P(punta, zi).y);
    ctx.stroke();
    ctx.restore();

    // franjas de la proa
    for (let k = 1; k <= 5; k++) {
      const z = zb - k * 22;
      const p1 = P(punta, z), p2 = P(a, z), p3 = P(b, z);
      ctx.strokeStyle = `rgba(90,200,235,${0.20 - k * 0.028})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
      ctx.stroke();
    }
    // luces de posición del espolón
    for (const [gx, gy, col] of [[2.2, 27, "#ff5b5b"], [2.2, 31, "#5bff9d"]]) {
      const p = P({ x: gx, y: gy }, Z_MEDIA + MURO - 4);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  /** faldón: cierra la franja vertical entre dos cubiertas para que el buque
   *  se lea como un solo cuerpo y no como tres bandejas apiladas */
  dibujarFaldones(ctx) {
    const tramos = [
      { x0: 5, x1: 47, y: 19, zBot: Z_MEDIA + MURO - 8, zTop: Z_ALTA },
      { x0: 5, x1: 47, y: 37, zBot: Z_BAJA + MURO - 8, zTop: Z_MEDIA },
    ];
    for (const t of tramos) {
      const a = this.proyectar(t.x0, t.y, t.zTop);
      const b = this.proyectar(t.x1, t.y, t.zTop);
      const c = this.proyectar(t.x1, t.y, t.zBot);
      const d = this.proyectar(t.x0, t.y, t.zBot);
      const g = ctx.createLinearGradient(0, a.y, 0, d.y);
      g.addColorStop(0, "#1d3b4e");
      g.addColorStop(0.5, "#122636");
      g.addColorStop(1, "#0a1a26");
      this.poly([a, b, c, d], g, ctx);

      // costillas estructurales y ventanas encendidas
      for (let x = t.x0 + 1; x < t.x1; x += 1.6) {
        const p1 = this.proyectar(x, t.y, t.zTop);
        const p2 = this.proyectar(x, t.y, t.zBot);
        ctx.strokeStyle = "rgba(90,190,225,.20)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
      for (let x = t.x0 + 2.2; x < t.x1 - 1; x += 3.2) {
        const zp = t.zBot + (t.zTop - t.zBot) * 0.5;
        const w = this.proyectar(x, t.y, zp);
        ctx.fillStyle = "rgba(255,215,140,.34)";
        ctx.fillRect(w.x - 2, w.y - 2, 4, 3);
      }
      // junta horizontal
      for (let k = 1; k <= 2; k++) {
        const z = t.zBot + ((t.zTop - t.zBot) * k) / 3;
        this.linea(this.proyectar(t.x0, t.y, z), this.proyectar(t.x1, t.y, z), "rgba(70,150,185,.16)", 1, ctx);
      }
      // arista superior e inferior luminosa
      ctx.save();
      ctx.shadowColor = "rgba(110,225,255,.6)";
      ctx.shadowBlur = 8;
      this.linea(a, b, "rgba(150,245,255,.85)", 2, ctx);
      this.linea(d, c, "rgba(110,205,240,.55)", 1.6, ctx);
      ctx.restore();
    }
  }

  dibujarContorno(ctx) {
    // perfil exterior del buque, siguiendo el escalonado real de las cubiertas
    const seg = [];
    const push = (a, b, c, d, z) => seg.push([this.proyectar(a, b, z), this.proyectar(c, d, z)]);
    // lado de popa (x = 47) escalonado
    push(47, 3, 47, 19, Z_ALTA + MURO);
    push(47, 19, 47, 37, Z_MEDIA + MURO);
    push(47, 37, 47, 55, Z_BAJA + MURO);
    push(47, 19, 47, 19, Z_MEDIA + MURO + 1);
    push(47, 37, 47, 37, Z_BAJA + MURO + 1);
    // cantos frontales de cada cubierta
    push(5, 3, 47, 3, Z_ALTA + MURO);
    push(4, 19, 47, 19, Z_MEDIA + MURO);
    push(5, 37, 47, 37, Z_BAJA + MURO);
    push(5, 55, 47, 55, Z_BAJA + MURO);
    // costado de estribor (x = 5), escalonado
    push(5, 3, 5, 19, Z_ALTA + MURO);
    push(4, 19, 4, 37, Z_MEDIA + MURO);
    push(5, 37, 5, 55, Z_BAJA + MURO);
    // espolón de proa
    push(1, 29, 5, 19, Z_MEDIA + MURO);
    push(1, 29, 5, 39, Z_BAJA + MURO);

    ctx.save();
    ctx.shadowColor = "rgba(90,225,255,.55)";
    ctx.shadowBlur = 9;
    ctx.strokeStyle = "rgba(150,245,255,.85)";
    ctx.lineWidth = 2.2;
    for (const [a, b] of seg) {
      if (Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5) continue;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }

  dibujarRampa(ctx) {
    // rampa del hangar: sale por la popa (eje +x) y baja hasta el agua
    const X0 = 46.4, X1 = 53, YA = 40, YB = 52, CAIDA = 34;
    const P = (x, y, z) => this.proyectar(x, y, z);

    // losa de la rampa
    this.poly([P(X0, YA, 0), P(X0, YB, 0), P(X1, YB, -CAIDA), P(X1, YA, -CAIDA)],
      "rgba(28,92,104,.92)", ctx);
    // travesaños
    for (let i = 1; i <= 7; i++) {
      const t = i / 8;
      this.linea(P(X0 + (X1 - X0) * t, YA, -CAIDA * t), P(X0 + (X1 - X0) * t, YB, -CAIDA * t),
        `rgba(120,245,235,${0.42 - t * 0.24})`, 1.6, ctx);
    }
    // franja central
    this.linea(P(X0, (YA + YB) / 2, 0), P(X1, (YA + YB) / 2, -CAIDA), "rgba(200,255,250,.32)", 1.6, ctx);
    // barandillas laterales
    for (const y of [YA, YB]) {
      this.linea(P(X0, y, 0), P(X1, y, -CAIDA), "rgba(150,255,245,.75)", 2.2, ctx);
      for (let i = 0; i <= 4; i++) {
        const t = i / 4;
        const x = X0 + (X1 - X0) * t, z = -CAIDA * t;
        this.linea(P(x, y, z), P(x, y, z + 7), "rgba(150,255,245,.4)", 1.2, ctx);
      }
      this.linea(P(X0, y, 7), P(X1, y, 7 - CAIDA), "rgba(150,255,245,.4)", 1.2, ctx);
    }
    // borde de unión con el casco
    this.linea(P(X0, YA, 0), P(X0, YB, 0), "rgba(190,255,250,.85)", 2.4, ctx);
  }

  // ---------- mobiliario ----------
  pantalla(gx, gy, gz, w, h, color, ctx = this.est) {
    const a = this.proyectar(gx, gy, gz + h);
    const b = this.proyectar(gx + w, gy, gz + h);
    const c = this.proyectar(gx + w, gy, gz);
    const d = this.proyectar(gx, gy, gz);
    this.poly([a, b, c, d], "rgba(8,20,28,.95)", ctx);
    this.linea(a, b, rgba(color, 0.85), 1.2, ctx);
    this.linea(a, d, rgba(color, 0.5), 1, ctx);
    for (let i = 1; i < 4; i++) {
      const y = gz + (h * i) / 4;
      const p1 = this.proyectar(gx + 0.2, gy, y);
      const p2 = this.proyectar(gx + w * (0.4 + Math.random() * 0.5), gy, y);
      this.linea(p1, p2, rgba(color, 0.35), 1, ctx);
    }
  }

  silla(gx, gy, gz, color, ctx = this.est) {
    this.caja(gx - 0.3, gy - 0.3, gz, 0.6, 0.6, 2.2, {
      top: oscuro(color, 0.55), left: oscuro(color, 0.68), right: oscuro(color, 0.75),
    }, ctx);
  }

  sala_puente(s, ctx) {
    const z = s.z;
    // pantalla principal envolvente
    this.pantalla(s.x + 1, s.y + 0.9, z + 6, s.w - 2, 22, "#7fe3ff", ctx);
    // tres bancos de consola
    for (let i = 0; i < 3; i++) {
      const gx = s.x + 1.4 + i * 2.8;
      this.caja(gx, s.y + s.h - 3.2, z, 2.2, 1.1, 5, {
        top: "#26313d", left: "#18222c", right: "#1e2935",
      }, ctx, { borde: "rgba(255,200,87,.45)" });
      this.pantalla(gx + 0.15, s.y + s.h - 3.1, z + 5, 1.9, 7, s.acento, ctx);
      this.silla(gx + 1.1, s.y + s.h - 1.5, z, s.acento, ctx);
    }
    // mesa holográfica
    const c = this.proyectar(s.cx + 1.2, s.cy + 1.4, z + 6);
    ctx.save();
    const gg = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, 26);
    gg.addColorStop(0, "rgba(255,200,87,.35)");
    gg.addColorStop(1, "rgba(255,200,87,0)");
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,220,140,.75)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 20, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,240,200,.6)";
    ctx.fillRect(c.x - 5, c.y - 16, 10, 7);
    ctx.restore();
    // bitácora en la pared
    this.placa(s.x + s.w - 3.4, s.y + 1.2, z + 2, 2.4, 0.5, "rgba(255,200,87,.18)", ctx);
  }

  sala_torre(s, ctx) {
    const z = s.z;
    const c = this.proyectar(s.cx, s.cy, z + 12);
    ctx.save();
    ctx.strokeStyle = "rgba(255,120,120,.55)";
    ctx.lineWidth = 1.4;
    for (const r of [8, 13, 18]) {
      ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = "rgba(255,150,150,.65)";
      ctx.fillRect(c.x + Math.cos(a) * 18 - 1, c.y + Math.sin(a) * 9 - 1, 2, 2);
    }
    ctx.restore();
    // puesto del vigía con binoculares
    this.caja(s.x + 2.2, s.y + 4, z, 2.4, 1.6, 4, { top: "#2c1e22", left: "#1b1216", right: "#221619" }, ctx);
    this.pantalla(s.x + 2.4, s.y + 4.1, z + 4, 2, 6, "#ff9b9b", ctx);
    // pértiga del radar
    const m = this.proyectar(s.x + 5, s.y + 2, z + MURO);
    this.linea(m, { x: m.x, y: m.y - 22 }, "rgba(255,140,140,.6)", 2, ctx);
  }

  sala_cubierta(s, ctx) {
    const z = s.z;
    // pista de vuelo marcada
    this.placa(s.x + 0.8, s.y + 0.8, z + 0.5, s.w - 1.6, s.h - 1.6, "rgba(92,225,230,.05)", ctx);
    for (let i = 0; i < 9; i++) {
      const p1 = this.proyectar(s.x + 4 + i * 1.9, s.y + 1.4, z + 0.7);
      const p2 = this.proyectar(s.x + 4 + i * 1.9, s.y + s.h - 1.4, z + 0.7);
      this.linea(p1, p2, "rgba(120,240,245,.14)", 3, ctx);
    }
    // helipuerto + helicóptero
    const cx = s.x + 7.2, cy = s.y + 7.6;
    const c = this.proyectar(cx, cy, z + 0.8);
    ctx.save();
    ctx.strokeStyle = "rgba(120,240,245,.55)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 34, 17, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(120,240,245,.25)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 26, 13, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(210,255,255,.8)";
    ctx.font = "bold 17px Consolas, monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("H", c.x, c.y + 1);
    ctx.restore();

    // fuselaje
    const h = this.proyectar(cx, cy, z + 7);
    ctx.save();
    const gf = ctx.createLinearGradient(h.x, h.y - 10, h.x, h.y + 10);
    gf.addColorStop(0, "#3c6478");
    gf.addColorStop(1, "#1b3040");
    ctx.fillStyle = gf;
    ctx.beginPath(); ctx.ellipse(h.x, h.y, 19, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2b4a5e";
    ctx.beginPath(); ctx.ellipse(h.x + 9, h.y - 5, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    // rotor
    ctx.strokeStyle = "rgba(160,245,255,.75)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(h.x - 26, h.y - 12); ctx.lineTo(h.x + 28, h.y - 12); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(h.x - 8, h.y - 4); ctx.lineTo(h.x - 26, h.y - 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(h.x + 8, h.y - 4); ctx.lineTo(h.x + 28, h.y - 12); ctx.stroke();
    // patines
    ctx.strokeStyle = "rgba(140,200,230,.6)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(h.x - 14, h.y + 8); ctx.lineTo(h.x + 14, h.y + 8); ctx.stroke();
    ctx.restore();

    // contenedores de carga
    for (let i = 0; i < 5; i++) {
      this.caja(s.x + 13 + (i % 3) * 2.1, s.y + 2.4 + Math.floor(i / 3) * 2.4, z,
        1.9, 2, 4 + (i % 3) * 1.6, {
        top: i % 2 ? "#2c404e" : "#3a2f22", left: "#182530", right: "#1e2b36",
      }, ctx, { borde: "rgba(92,225,230,.34)" });
    }
    // bidones de combustible
    for (let i = 0; i < 4; i++) {
      const p = this.proyectar(s.x + 13.4 + i * 1.3, s.y + 9.6, z);
      ctx.fillStyle = "#33424f";
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 3, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(p.x - 8, p.y - 3, 16, 3);
      ctx.fillStyle = "rgba(92,225,230,.35)";
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 3, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    // grúa de cubierta
    const gr = this.proyectar(s.x + 17.4, s.y + 12.6, z);
    ctx.save();
    ctx.strokeStyle = "rgba(150,240,255,.55)"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(gr.x, gr.y); ctx.lineTo(gr.x, gr.y - 40); ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(gr.x, gr.y - 40); ctx.lineTo(gr.x + 34, gr.y - 22); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(gr.x + 34, gr.y - 22); ctx.lineTo(gr.x + 34, gr.y + 4); ctx.stroke();
    ctx.fillStyle = "rgba(150,240,255,.7)";
    ctx.fillRect(gr.x + 30, gr.y + 4, 8, 5);
    ctx.restore();
    // mástil de señales
    const mastil = this.proyectar(s.x + 2.6, s.y + 13.4, z);
    this.linea(mastil, { x: mastil.x, y: mastil.y - 44 }, "rgba(150,240,255,.45)", 2, ctx);
    for (let i = 0; i < 4; i++) {
      const p = { x: mastil.x + (i - 1.5) * 8, y: mastil.y - 40 + i * 6 };
      this.linea({ x: mastil.x, y: mastil.y - 44 + i * 7 }, p, "rgba(150,240,255,.3)", 1, ctx);
    }
  }

  sala_radio(s, ctx) {
    const z = s.z;
    // escritorio de radio con ondas
    for (let i = 0; i < 3; i++) {
      const gx = s.x + 1.2 + i * 2.6;
      this.caja(gx, s.y + s.h - 3.4, z, 2, 1.2, 4.6, {
        top: "#2b1c33", left: "#1b1222", right: "#221629",
      }, ctx, { borde: "rgba(232,121,249,.4)" });
      this.pantalla(gx + 0.1, s.y + s.h - 3.3, z + 4.6, 1.8, 6.5, "#e879f9", ctx);
    }
    // antena parabólica
    const c = this.proyectar(s.cx + 0.6, s.y + 2.6, z + 4);
    ctx.save();
    ctx.strokeStyle = "rgba(232,121,249,.7)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 13, 7, -0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + 11, c.y - 15); ctx.stroke();
    ctx.fillStyle = "rgba(232,121,249,.9)";
    ctx.beginPath(); ctx.arc(c.x + 11, c.y - 15, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // tablero de frecuencias
    this.placa(s.x + 1, s.y + 1, z + 0.7, 3.4, 0.5, "rgba(232,121,249,.15)", ctx);
  }

  sala_boveda(s, ctx) {
    const z = s.z;
    // racks de servidores
    for (let i = 0; i < 4; i++) {
      const gx = s.x + 1 + (i % 2) * 3.6;
      const gy = s.y + 1.4 + Math.floor(i / 2) * 3.4;
      this.caja(gx, gy, z, 2.8, 1.5, 8, {
        top: "#12281f", left: "#0a1a13", right: "#0e2018",
      }, ctx, { borde: "rgba(92,245,160,.35)" });
      for (let k = 0; k < 4; k++) {
        const p = this.proyectar(gx + 0.3, gy + 1.5, z + 2 + k * 1.8);
        ctx.fillStyle = k % 2 ? "rgba(92,245,160,.85)" : "rgba(92,245,160,.35)";
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
    }
    // núcleo de datos
    const c = this.proyectar(s.cx + 1.4, s.cy + 2, z + 3);
    ctx.save();
    const g = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, 30);
    g.addColorStop(0, "rgba(92,245,160,.32)");
    g.addColorStop(1, "rgba(92,245,160,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 30, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(92,245,160,.6)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 20, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  sala_reunion(s, ctx) {
    const z = s.z;
    const c = this.proyectar(s.cx, s.cy, z + 3);
    // mesa holográfica
    ctx.save();
    const g = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, 32);
    g.addColorStop(0, "rgba(77,216,255,.4)");
    g.addColorStop(1, "rgba(77,216,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 34, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(120,235,255,.85)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 27, 13, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = "rgba(120,235,255,.35)";
    ctx.beginPath(); ctx.ellipse(c.x, c.y - 2, 19, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(180,245,255,.5)";
    ctx.fillRect(c.x - 6, c.y - 22, 12, 8);
    ctx.fillStyle = "rgba(255,255,255,.7)";
    for (let i = 0; i < 4; i++) ctx.fillRect(c.x - 4, c.y - 20 + i * 2, 8 - i * 1.6, 1);
    ctx.restore();
    for (const a of ASIENTOS) this.silla(a.x, a.y, z, s.acento, ctx);
    // pizarra de operaciones
    this.pantalla(s.x + 1, s.y + 0.9, z + 8, s.w - 2, 14, "#7fe3ff", ctx);
  }

  sala_comedor(s, ctx) {
    const z = s.z;
    // cocina al fondo
    this.caja(s.x + 1, s.y + 1, z, 4.4, 1.6, 5, { top: "#33301f", left: "#211f13", right: "#2a2718" }, ctx, { borde: "rgba(255,224,138,.35)" });
    for (let i = 0; i < 3; i++) {
      const p = this.proyectar(s.x + 1.6 + i * 1.4, s.y + 2.6, z + 5.4);
      ctx.fillStyle = "rgba(255,235,170,.75)";
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    // dos mesas largas
    for (let i = 0; i < 2; i++) {
      const gy = s.y + 4.6 + i * 4.2;
      this.caja(s.x + 2.4, gy, z, 6, 1.8, 3, { top: "#3a3524", left: "#231f14", right: "#2d2819" }, ctx, { borde: "rgba(255,224,138,.3)" });
      for (let k = 0; k < 4; k++) {
        const p = this.proyectar(s.x + 3 + k * 1.5, gy + 0.9, z + 3.6);
        ctx.fillStyle = "rgba(255,245,205,.8)";
        ctx.fillRect(p.x - 2, p.y - 1, 4, 2);
      }
      for (let k = 0; k < 3; k++) {
        this.silla(s.x + 3.2 + k * 2, gy - 0.6, z, s.acento, ctx);
        this.silla(s.x + 3.2 + k * 2, gy + 2.4, z, s.acento, ctx);
      }
    }
  }

  sala_dormitorio(s, ctx) {
    const z = s.z;
    // literas
    for (let i = 0; i < 6; i++) {
      const gx = s.x + 1.2 + (i % 2) * 4.4;
      const gy = s.y + 1.4 + Math.floor(i / 2) * 3;
      this.caja(gx, gy, z, 3.2, 1.6, 2.4, { top: "#242c46", left: "#141a2c", right: "#1b2136" }, ctx, { borde: "rgba(165,180,252,.3)" });
      this.placa(gx + 0.2, gy + 0.2, z + 2.5, 2.8, 1.2, "rgba(180,195,255,.45)", ctx);
      this.caja(gx, gy, z + 4.4, 3.2, 1.6, 2.2, { top: "#2a3452", left: "#171d31", right: "#1f2740" }, ctx, { borde: "rgba(165,180,252,.22)" });
      this.placa(gx + 0.2, gy + 0.2, z + 6.7, 2.8, 1.2, "rgba(150,170,235,.32)", ctx);
    }
    // taquillas
    for (let i = 0; i < 3; i++) {
      this.caja(s.x + s.w - 2.2, s.y + 1.6 + i * 1.6, z, 1.6, 1.3, 7, { top: "#2b3350", left: "#181d2e", right: "#202740" }, ctx, { borde: "rgba(165,180,252,.28)" });
    }
  }

  sala_almacen(s, ctx) {
    const z = s.z;
    // cajas apiladas
    const alturas = [4, 6, 3, 5, 7, 4];
    for (let i = 0; i < 6; i++) {
      const gx = s.x + 1 + (i % 3) * 2.6;
      const gy = s.y + 1.4 + Math.floor(i / 3) * 3.6;
      this.caja(gx, gy, z, 2, 1.6, alturas[i], {
        top: i % 2 ? "#3a2a1b" : "#33261a", left: "#1e1710", right: "#281e14",
      }, ctx, { borde: "rgba(255,157,92,.32)" });
      const p = this.proyectar(gx + 1, gy + 0.8, z + alturas[i] + 0.4);
      ctx.fillStyle = "rgba(255,190,120,.55)";
      ctx.fillRect(p.x - 3, p.y - 1, 6, 2);
    }
    // estantería lateral
    this.caja(s.x + s.w - 2, s.y + 1.2, z, 1.4, 6, 9, { top: "#2c2119", left: "#1a1310", right: "#221a14" }, ctx, { borde: "rgba(255,157,92,.28)" });
    for (let i = 0; i < 4; i++) {
      const p1 = this.proyectar(s.x + s.w - 2, s.y + 1.4 + i * 1.4, z + 2 + i * 2);
      const p2 = this.proyectar(s.x + s.w - 0.6, s.y + 1.4 + i * 1.4, z + 2 + i * 2);
      this.linea(p1, p2, "rgba(255,170,100,.35)", 1, ctx);
    }
  }

  sala_maquinas(s, ctx) {
    const z = s.z;
    // reactor central
    const c = this.proyectar(s.cx, s.cy + 1, z + 2);
    ctx.save();
    const g = ctx.createRadialGradient(c.x, c.y - 6, 2, c.x, c.y - 6, 40);
    g.addColorStop(0, "rgba(255,120,60,.55)");
    g.addColorStop(1, "rgba(255,120,60,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(c.x, c.y - 6, 40, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,150,90,.85)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(c.x, c.y - 4, 22, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(c.x, c.y - 12, 14, 7, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,200,140,.8)";
    ctx.beginPath(); ctx.ellipse(c.x, c.y - 10, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // turbinas
    for (let i = 0; i < 2; i++) {
      const gx = s.x + 1.2 + i * 3;
      this.caja(gx, s.y + 6.6, z, 2.4, 1.8, 6, { top: "#2d1f18", left: "#1a120e", right: "#221713" }, ctx, { borde: "rgba(255,122,69,.4)" });
      for (let k = 0; k < 3; k++) {
        const p = this.proyectar(gx + 0.4, s.y + 6.7, z + 1.6 + k * 1.6);
        ctx.fillStyle = "rgba(255,160,110,.6)";
        ctx.fillRect(p.x - 2, p.y - 1, 4, 2);
      }
    }
    // tuberías
    for (let i = 0; i < 3; i++) {
      const y = s.y + 1.4 + i * 1.1;
      const a = this.proyectar(s.x + 0.6, y, z + 20);
      const b = this.proyectar(s.x + s.w - 0.6, y, z + 20);
      this.linea(a, b, `rgba(255,140,90,${0.30 - i * 0.07})`, 2.4, ctx);
    }
  }

  sala_angar(s, ctx) {
    const z = s.z;
    // plataforma de aterrizaje
    this.placa(s.x + 1, s.y + 1, z + 0.6, s.w - 2, s.h - 2, "rgba(108,184,255,.07)", ctx);
    const c = this.proyectar(s.x + 4.4, s.y + 5, z + 1);
    ctx.save();
    ctx.strokeStyle = "rgba(140,205,255,.5)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 24, 12, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c.x - 18, c.y); ctx.lineTo(c.x + 18, c.y); ctx.stroke();
    ctx.restore();
    // dron
    const d = this.proyectar(s.x + 4.4, s.y + 5, z + 6);
    ctx.save();
    ctx.fillStyle = "#2a4459";
    ctx.beginPath(); ctx.ellipse(d.x, d.y, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(150,220,255,.8)"; ctx.lineWidth = 1.4;
    for (const [dx, dy] of [[-12, -5], [12, -5], [-12, 5], [12, 5]]) {
      ctx.beginPath(); ctx.ellipse(d.x + dx, d.y + dy * 0.6, 4, 2, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    // cajas de carga
    for (let i = 0; i < 3; i++) {
      this.caja(s.x + 6.4, s.y + 1.6 + i * 2, z, 1.8, 1.4, 4, {
        top: "#24384a", left: "#152430", right: "#1b2c3a",
      }, ctx, { borde: "rgba(108,184,255,.3)" });
    }
    // puerta del hangar
    this.panelX(s.x + 0.6, s.y + s.h, z, s.w - 1.2, 26, "rgba(20,40,56,.85)", ctx);
    this.linea(this.proyectar(s.x + 0.6, s.y + s.h, z + 26), this.proyectar(s.x + s.w - 0.6, s.y + s.h, z + 26), "rgba(108,184,255,.7)", 1.6, ctx);
  }

  /** detalles que llenan la sala: tuberías, rejillas, cajas, marcas de piso */
  detalle(s, ctx) {
    const z = s.z, a = s.acento, T = 0.9;
    const bx = s.x + T + 0.2, by = s.y + T + 0.2;
    const ex = s.x + s.w - T - 0.2, ey = s.y + s.h - T - 0.2;
    const caja = (gx, gy, w, d, h, col) =>
      this.caja(gx, gy, z, w, d, h, { top: col, left: oscuro(col, 0.5), right: oscuro(col, 0.34) }, ctx, { borde: rgba(a, 0.2) });

    // semilla estable por sala para que el desorden no cambie entre cuadros
    let sem = 0;
    for (const ch of s.id) sem = (sem * 31 + ch.charCodeAt(0)) % 9973;
    const rnd = () => ((sem = (sem * 1103515245 + 12345) % 2147483648) / 2147483648);

    // tubería y cableado sobre el muro del fondo
    const zp = z + MURO - 13;
    this.linea(this.proyectar(bx + 0.4, by + 0.4, zp), this.proyectar(ex - 0.4, by + 0.4, zp), rgba(a, 0.4), 2.4, ctx);
    this.linea(this.proyectar(bx + 0.4, by + 0.62, zp - 7), this.proyectar(ex - 0.4, by + 0.62, zp - 7), "rgba(150,175,195,.20)", 1.5, ctx);

    // rejillas de ventilación
    for (let gx = bx + 1; gx < ex - 1.2; gx += 3.4) {
      const p = this.proyectar(gx, by + 0.12, z + MURO - 27);
      ctx.fillStyle = "rgba(150,180,205,.20)";
      ctx.fillRect(p.x, p.y, 10, 6);
      ctx.fillStyle = "rgba(0,0,0,.5)";
      for (let k = 0; k < 3; k++) ctx.fillRect(p.x + 1, p.y + 1.2 + k * 1.5, 8, 0.9);
    }

    // marcas de piso: franjas de seguridad cerca de la puerta
    for (let k = 0; k < 3; k++) {
      const gy = ey - 1.4 + k * 0.45;
      const p1 = this.proyectar(bx + 1, gy, z + 0.4);
      const p2 = this.proyectar(ex - 1, gy, z + 0.4);
      this.linea(p1, p2, rgba(a, 0.16 + k * 0.06), 2, ctx);
    }

    // cajas, bidones y equipos repartidos
    const n = s.tipo === "cubierta" ? 6 : Math.round(6 + (s.w * s.h) / 22);
    for (let i = 0; i < n; i++) {
      const gx = bx + 0.7 + rnd() * Math.max(0.6, ex - bx - 2.6);
      const gy = by + 1.4 + rnd() * Math.max(0.6, ey - by - 3);
      const tipo = Math.floor(rnd() * 3);
      if (tipo === 0) {
        const hh = 2 + rnd() * 2.4;
        caja(gx, gy, 1.2 + rnd() * 1, 1 + rnd() * 0.6, hh, mix("#2a3646", a, 0.24));
        const p = this.proyectar(gx + 0.6, gy + 0.5, z + hh + 0.3);
        ctx.fillStyle = rgba(a, 0.55);
        ctx.fillRect(p.x - 3, p.y - 1, 6, 2);
      } else if (tipo === 1) {
        const r = 0.5 + rnd() * 0.22, hh = 2.2 + rnd() * 1.6;
        const p = this.proyectar(gx, gy, z);
        ctx.save();
        ctx.fillStyle = mix("#33404f", a, 0.2);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - hh, r * 20, r * 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(p.x - r * 20, p.y - hh, r * 40, hh);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 20, r * 10, 0, 0, Math.PI * 2);
        ctx.fillStyle = oscuro(mix("#33404f", a, 0.2), 0.35);
        ctx.fill();
        ctx.restore();
      } else {
        caja(gx, gy, 1.8 + rnd() * 1.4, 1, 2.6 + rnd() * 1.6, mix("#1e2b3a", a, 0.32));
        const p = this.proyectar(gx + 0.5, gy + 1, z + 3);
        ctx.fillStyle = rgba(claro(a, 0.5), 0.8);
        ctx.fillRect(p.x, p.y, 7, 4);
      }
    }

    // lámpara de techo colgante
    const lp = this.proyectar(s.cx, s.cy, z + MURO - 4);
    ctx.save();
    const lg = ctx.createRadialGradient(lp.x, lp.y, 1, lp.x, lp.y, 42);
    lg.addColorStop(0, rgba(a, 0.42));
    lg.addColorStop(1, rgba(a, 0));
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(lp.x, lp.y, 42, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // balizas de esquina
    for (const [gx, gy] of [[bx + 0.3, ey - 0.3], [ex - 0.3, ey - 0.3]]) {
      const p = this.proyectar(gx, gy, z + 1);
      ctx.fillStyle = rgba(a, 0.8);
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ---------- entidades ----------
  agregarEntidad(e) { e.z = zEn(e.gx, e.gy); this.entidades.push(e); return e; }

  salaEn(x, y) {
    for (const [id, s] of Object.entries(SALAS)) {
      if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return id;
    }
    return null;
  }

  calcularRuta(e, tx, ty) {
    const dest = this.salaEn(tx, ty);
    if (dest) e.sala = dest;
    return buscarRuta(e.gx, e.gy, tx, ty);
  }

  moverA(id, x, y, cb) {
    const e = this.entidades.find((k) => k.id === id);
    if (!e) return;
    e.ruta = this.calcularRuta(e, x, y);
    e.destino = 0;
    e.alLlegar = cb || null;
  }
  activar(id, on) { const e = this.entidades.find((k) => k.id === id); if (e) e.activo = !!on; }
  decir(id, texto, ms = 4500) {
    const e = this.entidades.find((k) => k.id === id);
    if (e) {
      e.burbuja = { texto: String(texto).slice(0, 190), hasta: this.t + ms };
      e.expresion = "hablando";
      e.expresionHasta = this.t + ms;
    }
  }
  expresar(id, nombre, ms = 2200) {
    const e = this.entidades.find((k) => k.id === id);
    if (e) { e.expresion = nombre; e.expresionHasta = this.t + ms; }
  }
  enlace(de, a, ms = 2800) { this.enlaces.push({ de, a, hasta: this.t + ms }); }
  destello(x, y, color, n = 14) {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, vel = 0.04 + Math.random() * 0.12;
      this.particulas.push({
        x, y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel * 0.6 - 0.05,
        vida: 700 + Math.random() * 500, t0: this.t, color,
      });
    }
  }

  actualizar(dt) {
    const d = dt * this.velocidad;
    const k = Math.min(1, d / 150);
    this.camX += (this.camTX - this.camX) * k;
    this.camY += (this.camTY - this.camY) * k;
    this.zoom += (this.zoomT - this.zoom) * k;
    this.radar = (this.radar + d * 0.0016) % (Math.PI * 2);

    if (this.entrega && this.t > this.entrega.hasta) this.entrega = null;
    if (this.salaAlarma && this.t > this.salaAlarma.hasta) this.salaAlarma = null;
    if (this._enfocoHasta && this.t > this._enfocoHasta && !this.entrega) {
      this._enfocoHasta = 0;
      this.encajar();
    }

    for (const e of this.entidades) {
      const zt = zEn(e.gx, e.gy);
      e.z = e.z === undefined ? zt : e.z + (zt - e.z) * Math.min(1, d / 340);

      if (!e.ruta || e.destino >= e.ruta.length) { e.caminando = false; e.frame = 0; continue; }
      const obj = e.ruta[e.destino], dx = obj.x - e.gx, dy = obj.y - e.gy, dist = Math.hypot(dx, dy);
      if (dist < 0.06) {
        e.gx = obj.x; e.gy = obj.y; e.destino++;
        if (e.destino >= e.ruta.length) {
          e.caminando = false; e.frame = 0;
          const cb = e.alLlegar; e.alLlegar = null;
          if (cb) cb();
        }
      } else {
        const paso = Math.min(dist, (e.velocidad || 2.4) * (d / 1000));
        e.gx += (dx / dist) * paso; e.gy += (dy / dist) * paso; e.caminando = true;
        if (Math.abs(dx) > Math.abs(dy)) e.dir = dx > 0 ? "right" : "left";
        else e.dir = dy > 0 ? "down" : "up";
        e.acum = (e.acum || 0) + d;
        const f = Math.floor(e.acum / 160) % 4;
        e.frame = f === 3 ? 0 : f;
      }
    }
    this.particulas = this.particulas.filter((p) => this.t - p.t0 < p.vida);
    for (const p of this.particulas) { p.x += p.vx * d * 0.06; p.y += p.vy * d * 0.06; p.vy += 0.00012 * d * 0.06; }
    this.enlaces = this.enlaces.filter((l) => l.hasta > this.t);
    if (this.lluvia && Math.random() < 0.22) {
      this.chispas.push({ x: 4 + Math.random() * 37, y: 4 + Math.random() * 36, t0: this.t, vida: 500 });
    }
    this.chispas = this.chispas.filter((c) => this.t - c.t0 < c.vida);
  }

  // ---------- fondo ----------
  dibujarFondo() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this._fondo) ctx.drawImage(this._fondo, 0, 0, this.W, this.H);

    // estrellas
    for (const s of this.estrellas) {
      const tw = 0.65 + 0.35 * Math.sin(this.t / 900 * s.f + s.x * 30);
      ctx.fillStyle = `rgba(200,230,255,${s.a * tw})`;
      ctx.fillRect(s.x * this.W, s.y * this.H, s.r, s.r);
    }
    ctx.restore();
  }

  dibujarLluvia() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = "rgba(70,120,170,.08)";
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.strokeStyle = "rgba(190,225,250,.3)";
    ctx.lineWidth = 1;
    const n = Math.floor((this.W * this.H) / 4600);
    for (let i = 0; i < n; i++) {
      const x = ((i * 197 + this.t * 0.24) % (this.W + 60)) - 30;
      const y = ((i * 331 + this.t * (0.78 + (i % 3) * 0.13)) % (this.H + 80)) - 40;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17); ctx.stroke();
    }
    for (const c of this.chispas) {
      const x = c.x * 20 + this.camX, y = c.y * 10 + this.camY;
      const ed = (this.t - c.t0) / c.vida;
      ctx.strokeStyle = `rgba(190,230,255,${0.4 * (1 - ed)})`;
      ctx.beginPath(); ctx.ellipse(x, y, 2 + ed * 6, 1 + ed * 3, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- entrega de misión / sala en alerta ----------
  dibujarAlarma() {
    const al = this.salaAlarma;
    if (!al) return;
    const s = SALAS[al.id];
    if (!s) return;
    const ctx = this.ctx;
    const p = this.proyectar(s.cx, s.cy, s.z + 4);
    const fase = (this.t - al.inicio) / Math.max(1, al.hasta - al.inicio);
    const pulso = 0.5 + 0.5 * Math.sin(this.t / 170);
    const intensidad = (1 - fase) * (0.45 + pulso * 0.4);
    const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 170);
    g.addColorStop(0, `rgba(255,55,55,${0.36 * intensidad})`);
    g.addColorStop(1, "rgba(255,40,40,0)");
    ctx.fillStyle = g;
    ctx.fillRect(p.x - 180, p.y - 180, 360, 360);

    const esquinas = [
      this.proyectar(s.x, s.y, s.z), this.proyectar(s.x + s.w, s.y, s.z),
      this.proyectar(s.x + s.w, s.y + s.h, s.z), this.proyectar(s.x, s.y + s.h, s.z),
    ];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(esquinas[0].x, esquinas[0].y);
    for (let i = 1; i < esquinas.length; i++) ctx.lineTo(esquinas[i].x, esquinas[i].y);
    ctx.closePath();
    ctx.strokeStyle = `rgba(255,70,70,${0.5 * intensidad + 0.2})`;
    ctx.lineWidth = Math.max(1.5, 3 / this.zoom);
    ctx.shadowColor = "#ff3838";
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.restore();
  }

  dibujarEntrega() {
    const en = this.entrega;
    if (!en) return;
    const A = this.entidades.find((e) => e.id === en.de), B = this.entidades.find((e) => e.id === en.a);
    if (!A || !B) return;
    const ctx = this.ctx;
    const p1 = this.proyectar(A.gx, A.gy, (A.z || 0) + 18);
    const p2 = this.proyectar(B.gx, B.gy, (B.z || 0) + 18);
    const u = Math.max(0, Math.min(1, (this.t - en.inicio) / (en.hasta - en.inicio)));
    const x = p1.x + (p2.x - p1.x) * u;
    const y = p1.y + (p2.y - p1.y) * u - Math.sin(u * Math.PI) * 26;
    const esc = Math.max(0.75, Math.min(1.35, this.zoom));

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(esc, esc);
    ctx.shadowColor = "#ffd166";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#f4e7c4";
    ctx.fillRect(-8, -5, 16, 11);
    ctx.strokeStyle = "#8a6a32";
    ctx.lineWidth = 1;
    ctx.strokeRect(-8, -5, 16, 11);
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(-8, -5); ctx.lineTo(0, 2); ctx.lineTo(8, -5);
    ctx.stroke();
    ctx.fillStyle = "#d64545";
    ctx.beginPath(); ctx.arc(0, 2, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ---------- entidades en pantalla ----------
  dibujarEntidad(e) {
    const ctx = this.ctx;
    const p = this.proyectar(e.gx, e.gy, e.z || 0);
    const esc = Math.max(0.55, this.zoom * 1.1), ancho = 30 * esc;

    ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 9 * esc, 4 * esc, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fill();

    if (e.activo || e.sel || this.hover === e) {
      const pulso = (Math.sin(this.t / 320 + (e.fase || 0)) + 1) / 2;
      const r = (14 + pulso * 8) * esc;
      const g = ctx.createRadialGradient(p.x, p.y - 20 * esc, 0, p.x, p.y - 20 * esc, r);
      g.addColorStop(0, rgba(e.color, e.sel ? 0.55 : 0.32));
      g.addColorStop(1, rgba(e.color, 0));
      ctx.beginPath(); ctx.arc(p.x, p.y - 20 * esc, r, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = rgba(e.color, 0.45 + pulso * 0.4);
      ctx.lineWidth = Math.max(1, 1.2 * this.zoom);
      ctx.beginPath(); ctx.arc(p.x, p.y, (11 + pulso * 2) * esc, 0, Math.PI * 2); ctx.stroke();
    }
    if (e.sel) {
      ctx.strokeStyle = "#ffc857"; ctx.lineWidth = Math.max(1, 1.4 * this.zoom);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 12 * esc, 5.4 * esc, 0, 0, Math.PI * 2); ctx.stroke();
      const r = 15 * esc;
      ctx.strokeStyle = "rgba(255,200,87,.8)";
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(p.x + sx * r, p.y + sy * r - sy * 5);
        ctx.lineTo(p.x + sx * r, p.y + sy * r);
        ctx.lineTo(p.x + sx * r - sx * 5, p.y + sy * r);
        ctx.stroke();
      }
    }
    let expr = e.expresionHasta > this.t ? e.expresion : null;
    if (!expr) expr = e.vida === "durmiendo" ? "dormido" : e.activo ? "serio" : "neutral";
    // parpadeo escalonado: cada agente tiene su fase, nunca todos a la vez
    if (expr !== "dormido" && Math.sin(this.t / 1750 + (e.fase || 0)) > 0.9975) expr = "dormido";

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(p.x - ancho / 2, p.y - ancho + 4 * esc);
    ctx.scale(esc, esc);
    pintarAvatar(ctx, e.id, e.frame || 0, e.dir || "down", expr);
    ctx.restore();

    const estado = e.vida;
    if (estado) {
      const txt = estado === "durmiendo" ? "z z z" : estado === "comiendo" ? "[comiendo]"
        : estado === "fumando" ? "[fumando]" : estado === "leyendo" ? "[en consola]" : "";
      if (txt) {
        ctx.font = `bold ${Math.max(9, 10 * this.zoom)}px Consolas, monospace`;
        ctx.textAlign = "center";
        ctx.fillStyle = estado === "durmiendo" ? "rgba(170,205,255,.9)" : "rgba(230,240,250,.85)";
        ctx.fillText(txt, p.x, p.y - ancho - 5 * esc);
      }
    }
    if (this.zoom > 0.45) {
      const fs = Math.max(8, 8.5 * Math.min(1.3, this.zoom));
      ctx.font = `bold ${fs}px Consolas, monospace`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const w = ctx.measureText(e.nombre).width, h = fs + 5;
      const bx = p.x - w / 2 - 3, by = p.y + 6;
      const choque = this._etiquetas.some((r) => bx < r.x + r.w && bx + w + 6 > r.x && by < r.y + r.h && by + h > r.y);
      if (!choque || e.sel || this.hover === e) {
        ctx.fillStyle = "rgba(5,12,18,.86)"; ctx.fillRect(bx, by, w + 6, h);
        ctx.strokeStyle = rgba(e.color, 0.6); ctx.lineWidth = 1; ctx.strokeRect(bx, by, w + 6, h);
        ctx.fillStyle = e.sel ? "#ffd36b" : e.color;
        ctx.fillText(e.nombre, p.x, by + h / 2);
        this._etiquetas.push({ x: bx, y: by, w: w + 6, h });
      }
    }
    if (e.activo) {
      const pulso = (Math.sin(this.t / 210) + 1) / 2;
      const cy = p.y - ancho - 5 * esc;
      ctx.beginPath(); ctx.arc(p.x, cy, 2.6 * esc, 0, Math.PI * 2);
      ctx.fillStyle = rgba("#4dd8ff", 0.5 + pulso * 0.5); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, cy, (5 + pulso * 6) * esc, 0, Math.PI * 2);
      ctx.strokeStyle = rgba("#4dd8ff", 0.5 - pulso * 0.42); ctx.lineWidth = 1.2; ctx.stroke();
    }
  }

  dibujarBurbuja(e) {
    const b = e.burbuja;
    if (!b || b.hasta < this.t) return;
    const ctx = this.ctx, p = this.proyectar(e.gx, e.gy, e.z || 0);
    const esc = Math.max(0.5, this.zoom * 1.1), alto = 30 * esc;
    const fs = Math.max(9, 10 * Math.min(1.25, this.zoom));
    ctx.font = `${fs}px Consolas, monospace`;
    const maxAncho = 210, palabras = b.texto.split(/\s+/), lineas = [];
    let actual = "";
    for (const w of palabras) {
      const prueba = actual ? actual + " " + w : w;
      if (ctx.measureText(prueba).width > maxAncho && actual) { lineas.push(actual); actual = w; }
      else actual = prueba;
    }
    if (actual) lineas.push(actual);
    const vis = lineas.slice(0, 4);
    if (lineas.length > 4) vis[3] = vis[3].slice(0, 20) + "…";
    const lh = fs * 1.42;
    const anchoCaja = Math.min(maxAncho + 16, Math.max(...vis.map((l) => ctx.measureText(l).width)) + 16);
    const altoCaja = vis.length * lh + 12;
    const bx = Math.max(6, Math.min(this.W - anchoCaja - 6, p.x - anchoCaja / 2));
    const by = Math.max(6, p.y - alto - altoCaja - 12);
    const restante = b.hasta - this.t;
    ctx.save();
    ctx.globalAlpha = restante < 350 ? restante / 350 : 1;
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 14;
    ctx.fillStyle = "rgba(7,14,21,.96)"; ctx.fillRect(bx, by, anchoCaja, altoCaja);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = e.color; ctx.lineWidth = 1.6; ctx.strokeRect(bx, by, anchoCaja, altoCaja);
    ctx.fillStyle = e.color; ctx.fillRect(bx, by, 3, altoCaja);
    ctx.beginPath(); ctx.moveTo(p.x - 5, by + altoCaja); ctx.lineTo(p.x + 5, by + altoCaja); ctx.lineTo(p.x, by + altoCaja + 6);
    ctx.closePath(); ctx.fillStyle = "rgba(7,14,18,.96)"; ctx.fill(); ctx.stroke();
    ctx.font = `bold ${Math.max(7, 8 * Math.min(1.2, this.zoom))}px Consolas, monospace`;
    ctx.fillStyle = e.color; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillText(e.nombre, bx + 8, by - 5);
    ctx.font = `${fs}px Consolas, monospace`; ctx.fillStyle = "#e3eef9"; ctx.textBaseline = "top";
    vis.forEach((l, i) => ctx.fillText(l, bx + 9, by + 7 + i * lh));
    ctx.restore();
  }

  dibujarEnlaces() {
    const ctx = this.ctx;
    for (const l of this.enlaces) {
      const A = this.entidades.find((e) => e.id === l.de), B = this.entidades.find((e) => e.id === l.a);
      if (!A || !B) continue;
      const p1 = this.proyectar(A.gx, A.gy, A.z || 0), p2 = this.proyectar(B.gx, B.gy, B.z || 0);
      const y1 = p1.y - 26 * this.zoom, y2 = p2.y - 26 * this.zoom;
      const mx = (p1.x + p2.x) / 2, my = Math.min(y1, y2) - 26 * this.zoom;
      ctx.save();
      ctx.setLineDash([6 * this.zoom, 4 * this.zoom]); ctx.lineDashOffset = -this.t / 22;
      ctx.strokeStyle = rgba(A.color, 0.85); ctx.lineWidth = 1.8 * this.zoom;
      ctx.shadowColor = A.color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(p1.x, y1); ctx.quadraticCurveTo(mx, my, p2.x, y2); ctx.stroke();
      ctx.setLineDash([]); ctx.shadowBlur = 0;
      const t2 = (Math.sin(this.t / 480) + 1) / 2;
      const bx = (1 - t2) ** 2 * p1.x + 2 * (1 - t2) * t2 * mx + t2 ** 2 * p2.x;
      const by = (1 - t2) ** 2 * y1 + 2 * (1 - t2) * t2 * my + t2 ** 2 * y2;
      ctx.beginPath(); ctx.arc(bx, by, 3.2 * this.zoom, 0, Math.PI * 2);
      ctx.fillStyle = "#fff"; ctx.shadowColor = A.color; ctx.shadowBlur = 12; ctx.fill();
      ctx.restore();
    }
  }

  dibujarEfectos() {
    const ctx = this.ctx, t = this.t;
    for (const ef of this.efectos) {
      const p = this.proyectar(ef.x, ef.y, ef.z || 0);
      if (ef.tipo === "lampara") {
        const pulso = 0.85 + Math.sin(t / 900 + ef.x) * 0.1;
        const r = 46 * this.zoom;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, rgba(ef.color, (this.noche ? 0.22 : 0.10) * pulso));
        g.addColorStop(1, rgba(ef.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgba(ef.color, 0.75);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.8 * this.zoom, 0, Math.PI * 2); ctx.fill();
      } else if (ef.tipo === "baliza") {
        const on = Math.sin(t / 500 + (ef.color === "#ff5b5b" ? 0 : Math.PI)) > 0;
        if (!on) continue;
        ctx.fillStyle = ef.color; ctx.shadowColor = ef.color; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.6 * this.zoom, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // reactor pulsante
    const rm = SALAS.maquinas;
    const rc = this.proyectar(rm.cx, rm.cy + 1, rm.z + 4);
    const pulso = (Math.sin(t / 620) + 1) / 2;
    const rg = ctx.createRadialGradient(rc.x, rc.y, 2, rc.x, rc.y, (30 + pulso * 16) * this.zoom);
    rg.addColorStop(0, `rgba(255,130,60,${0.22 + pulso * 0.2})`);
    rg.addColorStop(1, "rgba(255,130,60,0)");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(rc.x, rc.y, (30 + pulso * 16) * this.zoom, 0, Math.PI * 2); ctx.fill();

    // radar de la torre
    const tr = SALAS.torre;
    const rp = this.proyectar(tr.x + 5, tr.y + 2, tr.z + MURO + 22);
    ctx.save();
    ctx.strokeStyle = "rgba(255,120,120,.22)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(rp.x, rp.y, 13 * this.zoom, 0, Math.PI * 2); ctx.stroke();
    const ang = this.radar;
    const ex = rp.x + Math.cos(ang) * 13 * this.zoom;
    const ey = rp.y + Math.sin(ang) * 13 * this.zoom;
    const lg = ctx.createLinearGradient(rp.x, rp.y, ex, ey);
    lg.addColorStop(0, "rgba(255,120,120,.7)");
    lg.addColorStop(1, "rgba(255,120,120,0)");
    ctx.strokeStyle = lg; ctx.lineWidth = 2 * this.zoom;
    ctx.beginPath(); ctx.moveTo(rp.x, rp.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.restore();

    // humo de la chimenea
    for (let i = 0; i < 6; i++) {
      const ph = (t / 1800 + i / 6) % 1;
      const q = this.proyectar(44, 44, Z_ALTA + MURO + ph * 40);
      const r = (3 + ph * 9) * this.zoom;
      ctx.fillStyle = `rgba(190,205,215,${0.09 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(q.x + Math.sin(t / 700 + i) * 4, q.y, r, 0, Math.PI * 2); ctx.fill();
    }

    // partículas
    for (const p of this.particulas) {
      const q = this.proyectar(p.x, p.y, 0);
      ctx.fillStyle = rgba(p.color, Math.max(0, 1 - (this.t - p.t0) / p.vida));
      ctx.fillRect(q.x, q.y, 2.5 * this.zoom, 2.5 * this.zoom);
    }
  }

  dibujarEtiquetas() {
    const ctx = this.ctx;
    this._etiquetas = [];
    const ord = Object.values(SALAS).sort((a, b) => a.fila - b.fila);
    for (const s of ord) {
      // la etiqueta va sobre el piso, pegada al borde cercano de la sala:
      // así se lee como el rótulo pintado del mapa de referencia
      const abierta = s.tipo === "cubierta";
      const py = s.y + s.h * (abierta ? 0.62 : 0.74);
      const p = this.proyectar(s.cx, py, s.z + 1.5);
      const fs = Math.round(11 / Math.max(0.35, this.zoom));
      ctx.font = `bold ${fs}px Consolas, monospace`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const txt = String(s.corto || "").toUpperCase();
      const w = ctx.measureText(txt).width;
      const ancho = w + fs * 1.5;
      const h = fs + 6;
      const bx = p.x - ancho / 2, by = p.y - h / 2;
      if (this._etiquetas.some((r) => bx < r.x + r.w && bx + ancho > r.x && by < r.y + r.h && by + h > r.y)) continue;

      // halo oscuro: el rótulo cae sobre pisos de color y necesita contraste
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.95)";
      ctx.shadowBlur = 6;
      ctx.fillStyle = "rgba(0,0,0,.55)";
      ctx.fillRect(bx, by, ancho, h);
      ctx.restore();

      // viñeta de neón a la izquierda, como el punto del mapa
      ctx.save();
      ctx.shadowColor = rgba(s.acento, 0.9);
      ctx.shadowBlur = 8;
      ctx.fillStyle = s.acento;
      ctx.beginPath();
      ctx.arc(bx + fs * 0.5, p.y, Math.max(1.6, fs * 0.17), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = claro(s.acento, 0.72);
      ctx.fillText(txt, p.x + fs * 0.34, p.y + 0.5);
      this._etiquetas.push({ x: bx, y: by, w: ancho, h });
    }
  }

  dibujarHUD() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const x = this.W - 42, y = this.H - 52;
    ctx.strokeStyle = "rgba(120,200,225,.3)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,200,87,.9)";
    ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x - 4, y + 4); ctx.lineTo(x + 4, y + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(160,200,220,.75)";
    ctx.font = "bold 8px Consolas, monospace"; ctx.textAlign = "center";
    ctx.fillText("N", x, y - 20);
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(120,190,215,.4)";
    ctx.font = "8px Consolas, monospace";
    ctx.fillText(`AURORA · ${this.noche ? "NOCHE" : "DÍA"}${this.lluvia ? " · LLUVIA" : ""} · ${this.zoom.toFixed(2)}x`, 12, this.H - 12);
    ctx.restore();
  }

  render(dt) {
    const ctx = this.ctx;
    this.t += dt;
    // si el lienzo cambió de tamaño desde el último encuadre, reencuadrar
    if (this._wEncajada !== this.W || this._hEncajada !== this.H) this.encajar(true);
    this.actualizar(dt);
    this.dibujarFondo();

    ctx.setTransform(this.dpr * this.zoom, 0, 0, this.dpr * this.zoom, this.dpr * this.camX, this.dpr * this.camY);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.estatico, 0, 0, W_MUNDO, H_MUNDO);
    this.dibujarAlarma();
    ctx.imageSmoothingEnabled = false;
    this.dibujarEfectos();
    this.dibujarEtiquetas();
    const ents = [...this.entidades].sort((a, b) => a.gx + a.gy - (b.gx + b.gy));
    for (const e of ents) this.dibujarEntidad(e);
    this.dibujarEnlaces();
    this.dibujarEntrega();
    for (const e of ents) this.dibujarBurbuja(e);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.noche) {
      ctx.fillStyle = "rgba(6,14,36,.36)";
      ctx.fillRect(0, 0, this.W, this.H);
      for (const s of Object.values(SALAS)) {
        const p = this.proyectar(s.cx, s.cy, s.z);
        const x = p.x * this.zoom + this.camX, y = p.y * this.zoom + this.camY;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 38 * this.zoom);
        g.addColorStop(0, rgba(s.acento, 0.12));
        g.addColorStop(1, rgba(s.acento, 0));
        ctx.fillStyle = g; ctx.fillRect(x - 38, y - 38, 76, 76);
      }
    }
    if (this.lluvia) this.dibujarLluvia();
    if (this._vineta) ctx.drawImage(this._vineta, 0, 0, this.W, this.H);
    this.dibujarHUD();
  }

  hitTest(mx, my) {
    const w = this.inversa(mx, my);
    let mejor = null, mejorD = 28 / Math.max(this.zoom, 0.3);
    for (const e of this.entidades) {
      const p = this.proyectar(e.gx, e.gy, e.z || 0);
      const d = Math.hypot(w.x - p.x, w.y - (p.y - 16));
      if (d < mejorD) { mejorD = d; mejor = e; }
    }
    return mejor;
  }

  hitSala(mx, my) {
    const w = this.inversa(mx, my);
    for (const [id, s] of Object.entries(SALAS)) {
      const pts = [
        this.proyectar(s.x, s.y, s.z), this.proyectar(s.x + s.w, s.y, s.z),
        this.proyectar(s.x + s.w, s.y + s.h, s.z), this.proyectar(s.x, s.y + s.h, s.z),
      ];
      if (dentroPoligono(w.x, w.y, pts)) return id;
    }
    return null;
  }
}
