// ===== RUTAS DE DATOS =====
// Una sola fuente de verdad para saber dónde se guardan las cosas.
// En el escritorio instalado, "Program Files" no tiene permiso de escritura:
// por eso AURORA_DATOS apunta a %APPDATA%\Base Aurora\datos.

const fs = require("fs");
const os = require("os");
const path = require("path");

function resolver(nombre) {
  const carona = process.env[nombre];
  if (carona && carona.trim()) return path.resolve(carona.trim());
  return path.join(__dirname, "datos");
}

// Carpeta principal de datos (ajustes, tareas, misiones, auditoría, capturas).
const DATOS = resolver("AURORA_DATOS");

// Carpeta de claves de API añadidas desde la interfaz. Por defecto cuelga de
// DATOS, así que en el escritorio también acaba en %APPDATA% y no en el programa.
const CLAVES = resolver("AURORA_CLAVES");

// Carpeta de herramientas PC (archivos que crean/editan los agentes).
const ESPACIO = resolver("AURORA_ESPACIO");

function asegurar(dir) {
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  } catch {}
  return dir;
}

module.exports = { DATOS, CLAVES, ESPACIO, asegurar, resolver };
