// Verifica el módulo de sesión con Firebase: configuración, traducción de
// errores y construcción del perfil. Uso: node pruebas/sesion-firebase.mjs
import fs from "fs";
import path from "path";

const raiz = path.resolve(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname)).replace(/^\/([A-Za-z]:)/, "$1"), "..");
const fuente = fs.readFileSync(path.join(raiz, "public", "sesion.js"), "utf8");

// El módulo importa perfil.js (que a su vez importa avatares/audio del DOM):
// para esta prueba se sustituye por un stub con los escuadrones.
const escuadrones = [
  { id: "clasico", agentes: [{ id: "almirante", nombre: "ALMIRANTE" }, { id: "navegante", nombre: "NAVEGANTE" }] },
];

const almacen = new Map();
const contexto = {
  window: { AURORA_FIREBASE: null, AURORA_SERVIDOR: null },
  localStorage: {
    getItem: (k) => (almacen.has(k) ? almacen.get(k) : null),
    setItem: (k, v) => almacen.set(k, String(v)),
    removeItem: (k) => almacen.delete(k),
  },
  console,
  Date,
  JSON,
  String,
  Object,
  Array,
  Promise,
  import: async () => ({}),
  setTimeout,
  clearTimeout,
};
contexto.globalThis = contexto;

// Se reemplaza el import de ESCUADRONES por el stub.
const codigo = fuente
  .replace(/import \{ ESCUADRONES \} from "\.\/perfil\.js";/, "")
  .replace(/^export /gm, "");
const cuerpo = `
  const ESCUADRONES = ${JSON.stringify(escuadrones)};
  ${codigo}
  return { configNube, nubeDisponible, traducirError, perfilDesdeCuenta, perfilActivoLocal, guardarEnLocal, cerrarSesionLocal, guardarInvitado, perfilInvitado, recordarNube, ultimaCuentaNube };
`;
const fn = new Function("window", "localStorage", "console", "setTimeout", "clearTimeout", cuerpo);
const M = fn(contexto.window, contexto.localStorage, console, setTimeout, clearTimeout);

const fallos = [];
const ok = (cond, nombre, extra = "") => {
  if (cond) console.log(`  ✓ ${nombre}`);
  else { fallos.push(nombre + (extra ? " → " + extra : "")); console.log(`  ✗ ${nombre} ${extra}`); }
};

console.log("configuración de la nube");
ok(M.configNube() === null, "sin configuración devuelve null");
ok(M.nubeDisponible() === false, "sin configuración la nube está apagada");
contexto.window.AURORA_FIREBASE = { apiKey: "x", projectId: "demo" };
ok(M.configNube()?.projectId === "demo", "lee window.AURORA_FIREBASE");
contexto.window.AURORA_FIREBASE = null;
contexto.window.AURORA_SERVIDOR = { nube: { apiKey: "y", projectId: "inyectado" } };
ok(M.configNube()?.projectId === "inyectado", "lee la configuración inyectada por el servidor");
ok(M.nubeDisponible() === true, "con apiKey la nube queda activa");

console.log("traducción de errores");
ok(/contraseña/i.test(M.traducirError({ code: "auth/wrong-password" })), "contraseña incorrecta");
ok(/ventanas emergentes/i.test(M.traducirError({ code: "auth/popup-blocked" })), "ventana bloqueada");
ok(/dominio/i.test(M.traducirError({ code: "auth/unauthorized-domain" })), "dominio no autorizado");
ok(/permiso/i.test(M.traducirError({ code: "permission-denied" })), "permisos de Firestore");
ok(M.traducirError({ message: "algo raro" }) === "algo raro", "mensaje desconocido se conserva");

console.log("perfil desde cuenta");
const user = { uid: "u1", displayName: "Ana Pérez", email: "ana@correo.com", phoneNumber: null };
const pf = M.perfilDesdeCuenta(user, { metodo: "google" });
ok(pf.id === "u1" && pf.uid === "u1", "id = uid");
ok(pf.nombre === "Ana Pérez", "usa el nombre de la cuenta", pf.nombre);
ok(pf.agentes.length === 2, "trae tripulación del escuadrón");
ok(pf.metodo === "google", "guarda el método");
const sinNombre = M.perfilDesdeCuenta({ uid: "u2", email: "pepe@x.com" });
ok(sinNombre.nombre === "pepe", "sin displayName usa la parte del correo", sinNombre.nombre);

console.log("sesión local");
M.guardarEnLocal({ id: "p1", nombre: "Uno" });
ok(M.perfilActivoLocal()?.id === "p1", "guarda y recupera el perfil activo");
M.cerrarSesionLocal();
ok(M.perfilActivoLocal() === null, "cerrar sesión lo olvida");
M.recordarNube({ id: "u1", correo: "ana@correo.com" });
ok(M.ultimaCuentaNube()?.correo === "ana@correo.com", "recuerda la última cuenta");
M.guardarInvitado({ id: "inv1" });
ok(M.perfilInvitado()?.id === "inv1", "invitado persiste en la pestaña");

console.log(fallos.length ? `\n${fallos.length} fallo(s):\n- ${fallos.join("\n- ")}` : "\nTodo correcto");
process.exit(fallos.length ? 1 : 0);
