// ===== AVATARES PIXEL ART 32x32 =====
// Silueta con contorno, sombreado en tres tonos, equipo y rango propios.
// Sin imágenes externas: todo se dibuja por código.

const BASE = {
  contorno: "#070a0e",
  bota: "#151a22",
  botaLuz: "#2a323d",
  guante: "#1e242e",
  ojos: "#f4f7fb",
  pupila: "#12161c",
  boca: "#7a4a3a",
};

export const AVATARES = {
  almirante: {
    nombre: "ALMIRANTE",
    rango: "Almirante",
    uniforme: "#1b2740",
    uniforme2: "#2b3b58",
    uniforme3: "#101828",
    franja: "#e8b923",
    piel: "#e9bd93",
    pielS: "#c1906a",
    pelo: "#3a3a44",
    cabeza: "plato",
    visor: "#f6d97a",
    barba: 1,
    corp: 2,
    accesorio: "ninguno",
    emblema: "estrella",
    fondo: ["#3a2f10", "#10131b"],
  },
  navegante: {
    nombre: "NAVEGANTE",
    rango: "Capitán de Navío",
    uniforme: "#14384a",
    uniforme2: "#1e5570",
    uniforme3: "#0c2431",
    franja: "#4fa3d1",
    piel: "#d8a072",
    pielS: "#ab7a52",
    pelo: "#20180f",
    cabeza: "casco_antena",
    visor: "#7fd4f5",
    barba: 2,
    corp: 1,
    accesorio: "portatil",
    emblema: "brujula",
    fondo: ["#0d2f3d", "#0a1218"],
  },
  ingeniero: {
    nombre: "INGENIERO",
    rango: "Capitán de Fragata",
    uniforme: "#24351d",
    uniforme2: "#39502c",
    uniforme3: "#16220f",
    franja: "#7fb069",
    piel: "#a8734a",
    pielS: "#7f5433",
    pelo: "#171310",
    cabeza: "casco_obra",
    visor: "#b6f090",
    barba: 2,
    corp: 2,
    accesorio: "llave",
    emblema: "llave",
    fondo: ["#1f3016", "#0b110a"],
  },
  comunicaciones: {
    nombre: "COMUNICACIONES",
    rango: "Teniente de Navío",
    uniforme: "#3a2240",
    uniforme2: "#553060",
    uniforme3: "#241329",
    franja: "#c77dba",
    piel: "#d8a072",
    pielS: "#ab7a52",
    pelo: "#3d2418",
    cabeza: "auriculares",
    visor: "#eda8e0",
    barba: 0,
    corp: 0,
    accesorio: "micro",
    emblema: "onda",
    fondo: ["#331a3a", "#0d0a12"],
  },
  intendencia: {
    nombre: "INTENDENCIA",
    rango: "Teniente de Fragata",
    uniforme: "#3c2d1a",
    uniforme2: "#56411f",
    uniforme3: "#241a0e",
    franja: "#e08e5f",
    piel: "#e9bd93",
    pielS: "#c1906a",
    pelo: "#4a3520",
    cabeza: "gorra",
    visor: "#f5b98a",
    barba: 0,
    corp: 2,
    accesorio: "carpeta",
    emblema: "carpeta",
    fondo: ["#3a2a14", "#100c08"],
  },
  vigia: {
    nombre: "VIGÍA",
    rango: "Alférez de Navío",
    uniforme: "#3a1e1e",
    uniforme2: "#542c2c",
    uniforme3: "#221010",
    franja: "#e05f5f",
    piel: "#a8734a",
    pielS: "#7f5433",
    pelo: "#141010",
    cabeza: "casco_tactico",
    visor: "#ff8a8a",
    barba: 1,
    corp: 2,
    accesorio: "binoculares",
    emblema: "ojo",
    fondo: ["#341414", "#0f0a0a"],
  },
  hacker: {
    nombre: "HACKER",
    rango: "Teniente de Intendencia",
    uniforme: "#12211c",
    uniforme2: "#1d3a2f",
    uniforme3: "#0a1512",
    franja: "#4ff0a5",
    piel: "#c99a72",
    pielS: "#9a7150",
    pelo: "#0f0f12",
    cabeza: "capucha",
    visor: "#4ff0a5",
    barba: 0,
    corp: 0,
    accesorio: "portatil",
    emblema: "calavera",
    fondo: ["#0d2a20", "#060c0a"],
  },
};

// ---------- utilidades ----------
function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mezcla(a, b, t) {
  const A = hex(a), B = hex(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`;
}
function aclarar(c, t) {
  return mezcla(c, "#ffffff", t);
}
function oscurecer(c, t) {
  return mezcla(c, "#000000", t);
}

// ---------- avatares para agentes contratados ----------
// Genera un sprite determinista a partir del id. Si el agente trae color,
// se usa como franja para que coincida con el roster.
function hashTexto(s) {
  let h = 2166136261;
  const str = String(s || "agente");
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PAL_PIEL = ["#e9bd93", "#d8a072", "#a8734a", "#c99a72", "#8d6244", "#f0c9a4"];
const PAL_UNIF = ["#1b2740", "#14384a", "#1c3326", "#2a2340", "#3a1e1e", "#24303a"];
const PAL_PELO = ["#3a3a44", "#20180f", "#0f0f12", "#4a3524", "#5b5b63", "#141010"];
const CABEZAS = ["plato", "casco_antena", "auriculares", "gorra", "casco_tactico", "capucha"];
const EMBLEMAS = ["estrella", "brujula", "llave", "onda", "carpeta", "ojo"];
const ACCESORIOS = ["ninguno", "portatil", "llave", "micro", "carpeta", "binoculares"];

export function registrarAvatar(id, datos = {}) {
  if (AVATARES[id]) return AVATARES[id];
  const h = hashTexto(id);
  const pick = (arr, bits) => arr[(h >>> bits) % arr.length];
  const color = String(datos.color || "");
  const franja = /^#[0-9a-f]{6}$/i.test(color) ? color : pick(PAL_UNIF, 3);
  const uniforme = pick(PAL_UNIF, 5);
  const piel = pick(PAL_PIEL, 9);
  AVATARES[id] = {
    nombre: datos.nombre || String(id).toUpperCase(),
    rango: datos.rango || "Agente contratado",
    uniforme,
    uniforme2: aclarar(uniforme, 0.16),
    uniforme3: oscurecer(uniforme, 0.35),
    franja,
    piel,
    pielS: oscurecer(piel, 0.22),
    pelo: pick(PAL_PELO, 11),
    cabeza: pick(CABEZAS, 13),
    visor: aclarar(franja, 0.35),
    barba: (h >>> 17) % 3 === 0 ? 1 : 0,
    corp: (h >>> 19) % 2,
    accesorio: pick(ACCESORIOS, 21),
    emblema: pick(EMBLEMAS, 23),
    fondo: [oscurecer(uniforme, 0.55), "#080c12"],
  };
  return AVATARES[id];
}

/** Reemplaza por completo la ficha de un avatar (perfil personalizado). */
export function fijarAvatar(id, datos = {}) {
  const h = hashTexto(id);
  const pick = (arr, bits) => arr[(h >>> bits) % arr.length];
  const uniforme = datos.uniforme || pick(PAL_UNIF, 5);
  const piel = datos.piel || pick(PAL_PIEL, 9);
  const pelo = datos.pelo || pick(PAL_PELO, 11);
  const franja = datos.acento || datos.franja || aclarar(uniforme, 0.45);
  AVATARES[id] = {
    nombre: datos.nombre || String(id).toUpperCase(),
    rango: datos.rango || "Comandante",
    uniforme,
    uniforme2: aclarar(uniforme, 0.16),
    uniforme3: oscurecer(uniforme, 0.35),
    franja,
    piel,
    pielS: oscurecer(piel, 0.22),
    pelo,
    cabeza: datos.cabeza || (datos.genero === "mujer" ? "gorra" : "plato"),
    visor: aclarar(franja, 0.35),
    barba: datos.barba ? 1 : 0,
    corp: datos.corp ?? 1,
    accesorio: datos.accesorio || "ninguno",
    emblema: datos.emblema || "estrella",
    fondo: [oscurecer(uniforme, 0.55), "#080c12"],
  };
  return AVATARES[id];
}

// silueta de referencia (para el contorno)
const SILUETA = [
  [11, 6, 10, 9], // cabeza
  [9, 16, 14, 9], // torso
  [7, 17, 2, 8], // brazo izq
  [23, 17, 2, 8], // brazo der
  [11, 25, 4, 5], // pierna izq
  [17, 25, 4, 5], // pierna der
  [10, 29, 5, 2], // bota izq
  [17, 29, 5, 2], // bota der
];

// ---------- expresiones ----------
// Se aplican sobre el sprite de 32x32: cejas, ojos y boca cambian según el
// estado del agente (hablando, alerta, concentration, descanso...).
const EXPRESIONES = {
  neutral:     { ceja: 0, ojo: 2, boca: "linea" },
  contento:    { ceja: -1, ojo: 2, boca: "sonrisa" },
  serio:       { ceja: 1, ojo: 2, boca: "linea" },
  sorprendido: { ceja: -2, ojo: 3, boca: "o" },
  enojado:     { ceja: 2, ojo: 1, boca: "frown" },
  pensativo:   { ceja: 0, ojo: 1, boca: "sesgo" },
  dormido:     { ceja: 0, ojo: 0, boca: "linea" },
  hablando:    { ceja: 0, ojo: 2, boca: "habla" },
  triste:      { ceja: 2, ojo: 1, boca: "frown" },
};

export const LISTA_EXPRESIONES = Object.keys(EXPRESIONES);

/**
 * Pinta el avatar 32x32 en el contexto (asumiendo translate/escala ya aplicados).
 * frame: 0 idle | 1 paso A | 2 paso B
 * dir: down | up | left | right
 * expresion: neutral | contento | serio | sorprendido | enojado |
 *            pensativo | dormido | hablando | triste
 */
export function pintarAvatar(ctx, id, frame = 0, dir = "down", expresion = "neutral") {
  const a = AVATARES[id] || registrarAvatar(id);
  const ex = EXPRESIONES[expresion] || EXPRESIONES.neutral;

  const R = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const P = (x, y, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  };

  const paso = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  const atras = dir === "up";
  const ancho = a.corp === 2 ? 1 : 0;
  const x0 = 9 - ancho;
  const x1 = 22 + ancho;

  // ---------- contorno ----------
  for (const [x, y, w, h] of SILUETA) {
    R(x - 1, y - 1, w + 2, h + 2, BASE.contorno);
  }

  // ---------- sombra ----------
  ctx.fillStyle = "rgba(0,0,0,.32)";
  ctx.beginPath();
  ctx.ellipse(16, 30.5, 7, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---------- piernas ----------
  const li = Math.max(0, paso);
  const ld = Math.max(0, -paso);
  R(11, 25 + li, 4, 5 - li, a.uniforme3);
  R(17, 25 + ld, 4, 5 - ld, a.uniforme3);
  R(11, 25 + li, 1, 4 - li, a.uniforme); // luz pantalón
  R(17, 25 + ld, 1, 4 - ld, a.uniforme);
  // rodilleras
  R(12, 27 + li, 2, 1, oscurecer(a.uniforme, 0.45));
  R(18, 27 + ld, 2, 1, oscurecer(a.uniforme, 0.45));

  // ---------- botas ----------
  R(10, 29 + li, 5, 2, BASE.bota);
  R(17, 29 + ld, 5, 2, BASE.bota);
  R(10, 29 + li, 5, 1, BASE.botaLuz);
  R(17, 29 + ld, 5, 1, BASE.botaLuz);

  // ---------- torso ----------
  R(x0, 16, x1 - x0 + 1, 9, a.uniforme);
  R(x0, 16, 2, 9, a.uniforme3); // sombra izquierda
  R(x1 - 1, 16, 2, 9, a.uniforme2); // luz derecha
  // degradado superior (hombros)
  R(x0 + 2, 16, x1 - x0 - 3, 1, aclarar(a.uniforme, 0.14));

  // chaleco / correajes
  R(x0 + 2, 18, x1 - x0 - 3, 1, oscurecer(a.uniforme, 0.4));
  R(x0 + 2, 21, x1 - x0 - 3, 1, oscurecer(a.uniforme, 0.4));
  // cinturón
  R(x0, 23, x1 - x0 + 1, 2, oscurecer(a.uniforme, 0.55));
  R(15, 23, 2, 2, a.franja); // hebilla
  // bolsas del cinturón
  R(x0 + 1, 23, 2, 2, oscurecer(a.uniforme, 0.3));
  R(x1 - 2, 23, 2, 2, oscurecer(a.uniforme, 0.3));

  // emblema de pecho
  const emX = 15;
  switch (a.emblema) {
    case "estrella":
      P(emX, 19, a.franja);
      P(emX - 1, 20, a.franja);
      P(emX + 1, 20, a.franja);
      P(emX, 21, a.franja);
      break;
    case "brujula":
      P(emX, 19, a.franja);
      P(emX, 20, aclarar(a.franja, 0.5));
      P(emX, 21, a.franja);
      break;
    case "llave":
      R(emX, 19, 1, 3, a.franja);
      P(emX + 1, 19, a.franja);
      break;
    case "onda":
      R(emX - 1, 19, 3, 1, a.franja);
      P(emX, 20, a.franja);
      P(emX, 21, a.franja);
      break;
    case "carpeta":
      R(emX - 1, 19, 3, 3, a.franja);
      R(emX - 1, 19, 3, 1, aclarar(a.franja, 0.35));
      break;
    case "ojo":
      R(emX - 1, 20, 3, 1, a.franja);
      P(emX, 20, "#12161c");
      break;
    case "calavera":
      R(emX - 1, 19, 3, 2, a.franja);
      P(emX - 1, 21, a.franja);
      P(emX + 1, 21, a.franja);
      break;
  }

  // ---------- brazos ----------
  const b1 = paso;
  R(x0 - 2, 17, 2, 7, a.uniforme3);
  R(x1 + 1, 17 + Math.max(0, -b1), 2, 7, a.uniforme);
  // puños
  R(x0 - 2, 24, 2, 2, a.franja);
  R(x1 + 1, 24 + Math.max(0, -b1), 2, 2, a.franja);
  // manos
  R(x0 - 2, 26, 2, 1, BASE.guante);
  R(x1 + 1, 26 + Math.max(0, -b1), 2, 1, BASE.guante);
  // galones de rango en el brazo derecho
  R(x1 + 1, 18, 2, 1, a.franja);
  R(x1 + 1, 20, 2, 1, a.franja);

  // ---------- cuello ----------
  R(14, 15, 4, 2, a.pielS);

  // ---------- cabeza ----------
  R(11, 6, 10, 9, a.piel);
  R(11, 6, 2, 9, a.pielS); // sombra lateral
  R(20, 7, 1, 8, a.pielS);
  // orejas
  R(10, 10, 1, 2, a.pielS);
  R(21, 10, 1, 2, a.pielS);

  if (atras) {
    // nuca: pelo y nada de rostro
    R(11, 6, 10, 6, a.pelo);
    R(11, 11, 10, 4, a.pielS);
  } else {
    // pelo
    R(11, 5, 10, 2, a.pelo);
    R(11, 5, 2, 4, a.pelo);
    R(20, 5, 1, 4, a.pelo);
    R(12, 5, 6, 1, aclarar(a.pelo, 0.18));

    // cejas (inclinadas según ánimo)
    const cy = 8 - ex.ceja;
    R(12, cy, 3, 1, a.pelo);
    R(17, cy, 3, 1, a.pelo);
    if (expresion === "enojado" || expresion === "triste") {
      P(14, cy + 1, a.pelo);
      P(17, cy + 1, a.pelo);
    } else if (expresion === "contento" || expresion === "sorprendido") {
      P(12, cy + 1, a.pelo);
      P(19, cy + 1, a.pelo);
    }

    // ojos: el alto cambia con la expresión y se cierran al dormir/parpadear
    const altoOjo = Math.max(0, ex.ojo - 1);
    const ojo = (x) => {
      if (altoOjo <= 0) { R(x, 10, 3, 1, oscurecer(a.pielS, 0.35)); return; }
      R(x, 9, 2, altoOjo, BASE.ojos);
      P(x + (dir === "left" ? 0 : 1), 9 + Math.max(1, altoOjo - 1), BASE.pupila);
      if (altoOjo >= 3) P(x, 9, "#ffffff"); // brillo
    };
    if (dir === "left") {
      ojo(12);
      R(18, 9, 2, 1, a.pielS);
    } else if (dir === "right") {
      ojo(18);
      R(12, 9, 2, 1, a.pielS);
    } else {
      ojo(12);
      ojo(18);
    }
    // nariz
    P(15, 11, a.pielS);
    P(16, 11, a.pielS);

    // boca
    const boca = ex.boca;
    if (a.barba) R(13, 12, 6, 2, oscurecer(a.pelo, 0.2));
    if (a.barba === 2) {
      R(12, 11, 8, 1, oscurecer(a.pelo, 0.2));
      R(13, 13, 6, 1, oscurecer(a.pelo, 0.3));
    }
    if (boca === "sonrisa") {
      R(14, 12, 4, 1, BASE.boca);
      P(13, 11, BASE.boca); P(18, 11, BASE.boca);
    } else if (boca === "o") {
      R(15, 12, 2, 2, BASE.boca);
      P(15, 12, "#3a1f1f");
    } else if (boca === "frown") {
      R(14, 13, 4, 1, BASE.boca);
      P(13, 12, BASE.boca); P(18, 12, BASE.boca);
    } else if (boca === "sesgo") {
      R(14, 12, 3, 1, BASE.boca);
      P(17, 11, BASE.boca);
    } else if (boca === "habla") {
      R(14, 12, 4, 2, BASE.boca);
      R(15, 13, 2, 1, "#3a1f1f");
    } else {
      R(14, 12, 4, 1, BASE.boca);
      P(14, 12, oscurecer(BASE.boca, 0.3));
    }
  }

  // ---------- equipo de cabeza ----------
  switch (a.cabeza) {
    case "plato": {
      // gorra de plato de oficial: corona alta + visera
      R(10, 2, 12, 4, a.uniforme3);
      R(10, 2, 12, 1, a.uniforme2);
      R(9, 5, 14, 2, a.uniforme3); // visera
      R(9, 6, 14, 1, oscurecer(a.uniforme3, 0.5));
      // banda dorada
      R(10, 4, 12, 1, a.franja);
      // insignia
      R(15, 1, 2, 1, a.franja);
      R(14, 2, 4, 1, a.franja);
      break;
    }
    case "casco_antena": {
      R(10, 3, 12, 4, a.uniforme3);
      R(10, 3, 12, 1, a.uniforme2);
      R(10, 6, 12, 1, oscurecer(a.uniforme3, 0.4));
      R(21, 1, 1, 3, a.franja); // antena
      P(21, 0, aclarar(a.franja, 0.6));
      // visor luminoso
      R(12, 8, 8, 1, a.visor);
      break;
    }
    case "casco_obra": {
      R(10, 3, 12, 4, "#e0a83a");
      R(10, 3, 12, 1, "#f2c463");
      R(9, 6, 14, 1, "#b98a25");
      R(15, 1, 2, 2, a.visor); // lámpara
      R(14, 6, 1, 1, "#b98a25");
      break;
    }
    case "auriculares": {
      R(11, 4, 10, 2, a.pelo);
      R(11, 5, 2, 3, a.pelo);
      R(19, 5, 2, 3, a.pelo);
      // diadema
      R(10, 3, 12, 1, a.uniforme3);
      // copas
      R(9, 8, 2, 4, a.franja);
      R(21, 8, 2, 4, a.franja);
      R(9, 8, 2, 1, aclarar(a.franja, 0.4));
      R(21, 8, 2, 1, aclarar(a.franja, 0.4));
      break;
    }
    case "gorra": {
      R(10, 3, 12, 3, a.uniforme3);
      R(10, 3, 12, 1, a.uniforme2);
      R(9, 6, 14, 1, oscurecer(a.uniforme3, 0.4));
      R(10, 5, 12, 1, a.franja);
      R(15, 4, 2, 1, a.franja);
      break;
    }
    case "casco_tactico": {
      R(10, 3, 12, 4, a.uniforme3);
      R(10, 3, 12, 1, a.uniforme2);
      R(9, 6, 14, 1, oscurecer(a.uniforme3, 0.5));
      // gafas tácticas
      R(11, 8, 10, 2, a.visor);
      R(11, 8, 10, 1, aclarar(a.visor, 0.35));
      R(15, 8, 1, 2, a.uniforme3);
      // soporte lateral
      R(21, 7, 1, 3, a.uniforme3);
      break;
    }
    case "capucha": {
      // capucha que cubre la cabeza
      R(10, 3, 12, 8, a.uniforme3);
      R(10, 3, 12, 1, a.uniforme2);
      R(11, 6, 10, 3, oscurecer(a.uniforme3, 0.45)); // sombra interior
      R(10, 10, 1, 4, a.uniforme3);
      R(21, 10, 1, 4, a.uniforme3);
      // visor digital sobre los ojos
      R(11, 9, 10, 2, a.visor);
      R(11, 9, 10, 1, aclarar(a.visor, 0.5));
      R(15, 9, 1, 2, "#0b1410");
      break;
    }
  }

  // ---------- accesorios ----------
  switch (a.accesorio) {
    case "portatil":
      // portátil entre las manos
      R(12, 25, 9, 1, "#2b3542");
      R(12, 24, 9, 1, a.franja);
      R(13, 26, 7, 1, "#141a22");
      break;
    case "llave":
      R(22, 22, 1, 5, "#9aa6b5");
      P(22, 21, "#c9d4e2");
      P(23, 26, "#9aa6b5");
      break;
    case "micro":
      // boom del micrófono
      R(20, 11, 1, 3, a.franja);
      R(19, 14, 2, 1, a.franja);
      break;
    case "carpeta":
      R(19, 21, 5, 4, "#c08a4a");
      R(19, 21, 5, 1, "#e0aa66");
      R(20, 22, 3, 1, "#8a5f30");
      break;
    case "binoculares":
      R(11, 20, 2, 3, "#20262e");
      R(18, 20, 2, 3, "#20262e");
      R(11, 20, 2, 1, "#3a4450");
      R(18, 20, 2, 1, "#3a4450");
      R(13, 21, 5, 1, "#2b333d");
      break;
  }
}

/** canvas cuadrado con el avatar pintado */
export function canvasAvatar(id, tam = 72, dir = "down", expresion = "neutral") {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  pintarAvatar(ctx, id, 0, dir, expresion);
  c.style.width = tam + "px";
  c.style.height = tam + "px";
  c.style.imageRendering = "pixelated";
  return c;
}

/** retrato grande para el expediente: fondo, halo y marco */
export function canvasRetrato(id, w = 116, h = 132, expresion = "neutral") {
  const a = AVATARES[id] || registrarAvatar(id);
  const esc = 3;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, a.fondo[0]);
  g.addColorStop(1, a.fondo[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // rejilla
  ctx.strokeStyle = "rgba(255,255,255,.045)";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }

  // halo
  const r = ctx.createRadialGradient(w / 2, h * 0.62, 4, w / 2, h * 0.62, w * 0.55);
  r.addColorStop(0, (a.franja || "#3fd0c9") + "55");
  r.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, w, h);

  // avatar
  ctx.save();
  ctx.translate(w / 2 - 16 * esc, h / 2 - 16 * esc + 8);
  ctx.scale(esc, esc);
  pintarAvatar(ctx, id, 0, "down", expresion);
  ctx.restore();

  // marco
  ctx.strokeStyle = (a.franja || "#3fd0c9") + "aa";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  ctx.strokeStyle = "rgba(255,255,255,.10)";
  ctx.lineWidth = 1;
  ctx.strokeRect(4.5, 4.5, w - 9, h - 9);

  // esquinas
  ctx.fillStyle = a.franja || "#3fd0c9";
  const e = 7;
  ctx.fillRect(0, 0, e, 2);
  ctx.fillRect(0, 0, 2, e);
  ctx.fillRect(w - e, 0, e, 2);
  ctx.fillRect(w - 2, 0, 2, e);
  ctx.fillRect(0, h - 2, e, 2);
  ctx.fillRect(0, h - e, 2, e);
  ctx.fillRect(w - e, h - 2, e, 2);
  ctx.fillRect(w - 2, h - e, 2, e);

  c.style.width = w + "px";
  c.style.height = h + "px";
  c.style.imageRendering = "pixelated";
  return c;
}
