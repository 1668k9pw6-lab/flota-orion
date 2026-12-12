// ===== HERRAMIENTAS DE CÓDIGO / PC CON PERMISO EXPLÍCITO =====
// Acceso controlado a archivos para crear y modificar código.
// - off: sin acceso
// - workspace: solo la carpeta "espacio-trabajo/"
// - proyecto: raíz del proyecto, excluyendo secretos y estado local
// - pc: raíces adicionales declaradas en FLOTA_RUTAS_PERMITIDAS
// Nunca borra archivos, nunca ejecuta comandos y siempre hace backup antes de escribir.

const fs = require("fs");
const path = require("path");

const { DATOS } = require("./rutas.js");
const { crearExeMensaje } = require("./plantillas-exe.js");

const RAIZ = __dirname;
const ESPACIO = process.env.AURORA_ESPACIO
  ? path.resolve(process.env.AURORA_ESPACIO)
  : path.join(RAIZ, "espacio-trabajo");
const BACKUPS = path.join(DATOS, "backups");
const AUDITORIA = path.join(DATOS, "auditoria.log");
const MAX_ARCHIVO = 400 * 1024;

for (const d of [ESPACIO, BACKUPS]) {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
}

const SEGMENTOS_PROTEGIDOS = new Set([
  ".git", "node_modules", "datos", "capturas", "capturas-electron",
  "android", "dist", "build", ".env", ".env.local", ".env.publico",
]);

function modoActual() {
  try {
    const A = require("./ajustes.js").leer();
    return String(A.codigo || "off");
  } catch {
    return "off";
  }
}

function rutasExtra() {
  return String(process.env.FLOTA_RUTAS_PERMITIDAS || "")
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => path.resolve(RAIZ, s));
}

function raicesPermitidas() {
  const modo = modoActual();
  if (modo === "off") return [];
  if (modo === "workspace") return [ESPACIO];
  if (modo === "proyecto") return [RAIZ];
  if (modo === "pc") return [ESPACIO, RAIZ, ...rutasExtra()];
  return [];
}

function dentro(root, target) {
  const r = path.resolve(root).toLowerCase();
  const t = path.resolve(target).toLowerCase();
  return t === r || t.startsWith(r + path.sep);
}

function auditar(agente, accion, ruta, resultado) {
  try {
    const linea = `${new Date().toISOString()} | ${agente || "sistema"} | ${accion} | ${ruta} | ${String(resultado).slice(0, 160).replace(/\s+/g, " ")}\n`;
    fs.appendFileSync(AUDITORIA, linea, "utf8");
  } catch {}
}

function protegido(root, abs) {
  const objetivo = path.resolve(abs);
  if (path.resolve(objetivo).split(path.sep).some((p) => SEGMENTOS_PROTEGIDOS.has(p))) return true;
  const rel = path.relative(root, objetivo);
  return rel.split(path.sep).some((p) => SEGMENTOS_PROTEGIDOS.has(p));
}

function denegar(accion, ruta, mensaje) {
  auditar("sistema", accion, ruta, "DENEGADO " + mensaje);
  throw new Error("PERMISO DENEGADO: " + mensaje);
}

function resolver(ruta, { escribir = false } = {}, accion = "pc_resolver") {
  const modo = modoActual();
  const raices = raicesPermitidas();
  if (!raices.length) denegar(accion, ruta, "activa el permiso de código en Ajustes.");
  if (typeof ruta !== "string" || !ruta.trim()) denegar(accion, ruta, "ruta vacía");

  const relativo = String(ruta).trim().replace(/[\\/]+/g, path.sep);
  const esLab = relativo.toLowerCase() === "espacio-trabajo" || relativo.toLowerCase().startsWith("espacio-trabajo" + path.sep);
  const entrada = path.isAbsolute(ruta)
    ? path.resolve(ruta)
    : esLab
      ? path.resolve(ESPACIO, relativo.slice("espacio-trabajo".length).replace(/^[/\\]/, ""))
      : path.resolve(RAIZ, ruta);
  const root = raices.find((r) => dentro(r, entrada));
  if (!root) denegar(accion, ruta, "ruta fuera de las carpetas permitidas");
  if (protegido(root, entrada)) denegar(accion, ruta, "ruta protegida por seguridad");
  if (escribir && !["workspace", "proyecto", "pc"].includes(modo)) {
    denegar(accion, ruta, "permiso de escritura no activado");
  }

  let real = entrada;
  try { real = fs.realpathSync(entrada); } catch { /* archivo nuevo */ }
  const rootReal = raices.find((r) => dentro(r, real));
  if (!rootReal) denegar(accion, ruta, "ruta resuelta fuera de las carpetas permitidas");
  if (protegido(rootReal, real)) denegar(accion, ruta, "ruta protegida por seguridad");
  return { abs: entrada, root: rootReal, real, modo };
}

function respondePermiso(agente, accion, ruta, permitido, detalle = "") {
  auditar(agente, accion, ruta, `${permitido ? "OK" : "DENEGADO"} ${detalle}`);
  if (!permitido) throw new Error("PERMISO DENEGADO: " + detalle);
}

function listar(ruta, agente) {
  const { abs } = resolver(ruta || ".", {}, "pc_listar");
  let items;
  try {
    items = fs.readdirSync(abs, { withFileTypes: true }).map((d) => ({
      nombre: d.name + (d.isDirectory() ? "/" : ""),
      tipo: d.isDirectory() ? "dir" : "archivo",
    }));
  } catch (e) {
    auditar(agente, "pc_listar", ruta, "ERROR " + e.message);
    throw e;
  }
  auditar(agente, "pc_listar", ruta, `OK ${items.length}`);
  return items.slice(0, 300).map((i) => `${i.tipo === "dir" ? "▸" : "·"} ${i.nombre}`).join("\n") || "(vacío)";
}

function leer(ruta, maxLineas, agente) {
  const { abs } = resolver(ruta, {}, "pc_leer");
  const stats = fs.statSync(abs);
  if (!stats.isFile()) throw new Error("no es un archivo");
  if (stats.size > MAX_ARCHIVO) throw new Error("archivo demasiado grande");
  const lineas = fs.readFileSync(abs, "utf8").split(/\r?\n/);
  const n = Math.max(1, Math.min(600, Number(maxLineas) || 200));
  const salida = lineas.slice(0, n).join("\n");
  auditar(agente, "pc_leer", ruta, `OK ${Math.min(n, lineas.length)} líneas`);
  return salida + (lineas.length > n ? `\n… ${lineas.length - n} líneas más` : "");
}

function backupSiExiste(abs) {
  if (!fs.existsSync(abs)) return null;
  const nombre = path.basename(abs).replace(/[^a-zA-Z0-9._-]/g, "_");
  const destino = path.join(BACKUPS, `${Date.now()}-${nombre}.bak`);
  fs.copyFileSync(abs, destino);
  return destino;
}

function escribirAtomicamente(abs, contenido) {
  const tmp = abs + ".aurora-tmp";
  fs.writeFileSync(tmp, contenido, "utf8");
  fs.renameSync(tmp, abs);
}

function crear(ruta, contenido, agente) {
  const { abs } = resolver(ruta, { escribir: true }, "pc_crear");
  if (fs.existsSync(abs)) throw new Error("el archivo ya existe; usa pc_editar");
  const texto = String(contenido ?? "");
  if (Buffer.byteLength(texto, "utf8") > MAX_ARCHIVO) throw new Error("contenido demasiado grande");
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const b = backupSiExiste(abs);
  escribirAtomicamente(abs, texto);
  auditar(agente, "pc_crear", ruta, "OK " + (b ? "con backup" : "nuevo"));
  return `Archivo creado: ${path.relative(RAIZ, abs)}`;
}

function crearCarpeta(ruta, agente) {
  const { abs } = resolver(ruta, { escribir: true }, "pc_mkdir");
  if (fs.existsSync(abs)) {
    auditar(agente, "pc_mkdir", ruta, "YA EXISTIA");
    return `La carpeta ya existe: ${path.relative(RAIZ, abs)}`;
  }
  fs.mkdirSync(abs, { recursive: true });
  auditar(agente, "pc_mkdir", ruta, "OK");
  return `Carpeta creada: ${path.relative(RAIZ, abs)}`;
}

// Crea un .exe real de Windows que abre una ventana con un mensaje.
// La plantilla es fija: el modelo solo elige el texto, nunca aporta código.
function crearExeDeMensaje(ruta, mensaje, titulo, agente) {
  const descrito = String(ruta || "").trim();
  if (!descrito) denegar("pc_exe_mensaje", ruta, "falta la ruta del ejecutable");
  const conExtension = /\.exe$/i.test(descrito) ? descrito : descrito + ".exe";
  const { abs } = resolver(conExtension, { escribir: true }, "pc_exe_mensaje");
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const b = backupSiExiste(abs);
  const r = crearExeMensaje(abs, mensaje, titulo);
  auditar(agente, "pc_exe_mensaje", conExtension,
    `OK ${r.bytes} bytes; backup=${b ? "sí" : "no"}; mensaje=${r.mensaje.slice(0, 60)}`);
  return `Ejecutable creado: ${abs} (${r.bytes} bytes). Al abrirlo muestra la ventana "${r.titulo}" con el texto "${r.mensaje}". ${b ? "Backup del archivo anterior guardado." : ""}`;
}

function editar(ruta, buscar, reemplazar, todo, agente) {
  const { abs } = resolver(ruta, { escribir: true }, "pc_editar");
  if (!fs.existsSync(abs)) throw new Error("archivo no encontrado");
  const original = fs.readFileSync(abs, "utf8");
  if (original.length > MAX_ARCHIVO) throw new Error("archivo demasiado grande");
  const aguja = String(buscar ?? "");
  if (!aguja) throw new Error("falta texto a buscar");
  const reemplazo = String(reemplazar ?? "");
  const partes = original.split(aguja);
  const coincidencias = partes.length - 1;
  if (!coincidencias) throw new Error("texto a buscar no encontrado; no se modificó nada");
  if (coincidencias > 1 && !todo) throw new Error(`hay ${coincidencias} coincidencias; usa todo=true o haz la búsqueda más específica`);
  const actualizado = todo ? partes.join(reemplazo) : original.replace(aguja, reemplazo);
  const b = backupSiExiste(abs);
  escribirAtomicamente(abs, actualizado);
  auditar(agente, "pc_editar", ruta, `OK ${coincidencias} cambio(s); backup=${b ? "sí" : "no"}`);
  return `Archivo modificado: ${path.relative(RAIZ, abs)} (${coincidencias} cambio(s)). Backup: ${b ? path.relative(RAIZ, b) : "no existía"}`;
}

function estado() {
  const modo = modoActual();
  return {
    modo,
    raices: raicesPermitidas().map((r) => path.relative(RAIZ, r) || "."),
    espacio: path.relative(RAIZ, ESPACIO),
    backups: path.relative(RAIZ, BACKUPS),
  };
}

module.exports = { listar, leer, crear, crearCarpeta, crearExeDeMensaje, editar, estado, resolver, auditar, ESPACIO };
