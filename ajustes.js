// ===== AJUSTES PERSISTENTES =====
const fs = require("fs");
const path = require("path");

const { DATOS: DIR } = require("./rutas.js");
if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
const ARCHIVO = path.join(DIR, "ajustes.json");

const BASE = {
  sonido: true,
  noche: false,
  lluvia: false,
  vidaAutonoma: true,
  velocidad: 1,
  permisos: "lectura", // off | lectura | operativo (diagnóstico del Hacker)
  codigo: "off", // off | workspace | proyecto | pc (crear/editar archivos)
  capturas: true,
  informeGraficos: true,
};

let A = cargar();

function cargar() {
  try {
    return { ...BASE, ...JSON.parse(fs.readFileSync(ARCHIVO, "utf8")) };
  } catch {
    return { ...BASE };
  }
}

function guardar() {
  fs.writeFileSync(ARCHIVO, JSON.stringify(A, null, 2), "utf8");
}

function leer() {
  return { ...A };
}

function actualizar(patch) {
  const permitido = {};
  for (const k of Object.keys(BASE)) {
    if (patch[k] !== undefined) permitido[k] = patch[k];
  }
  if (permitido.permisos && !["off", "lectura", "operativo"].includes(permitido.permisos)) {
    delete permitido.permisos;
  }
  if (permitido.codigo && !["off", "workspace", "proyecto", "pc"].includes(permitido.codigo)) {
    delete permitido.codigo;
  }
  A = { ...A, ...permitido };
  guardar();
  return { ...A };
}

module.exports = { leer, actualizar };
