// ===== SESIÓN DE LA BASE =====
// Un "cuartel" puede vivir en tres sitios, en este orden de preferencia:
//   1. En la nube (Firebase Auth + Firestore) si el administrador configuró
//      `public/firebase-config.js`. Es lo que permite entrar desde cualquier
//      equipo, con Google, correo, teléfono o usuario y contraseña.
//   2. En este navegador (localStorage), para uso sin internet y sin cuenta.
//   3. Como invitado: perfil temporal que no se guarda en ningún sitio.
//
// Este módulo no pinta nada: solo resuelve quién eres y devuelve el perfil.
// La interfaz vive en `acceso.js`.

import { ESCUADRONES } from "./perfil.js";

const KEY_PF = "aurora_perfiles_v2";
const KEY_ACT = "aurora_perfil_activo_v2";
const KEY_NUBE = "aurora_nube_perfil_v1";
const KEY_INVITADO = "aurora_invitado_v1";

// ---------- utilidades locales (mismo formato que perfil.js) ----------
function leerPerfiles() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY_PF) || "[]");
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

function escribirPerfiles(lista) {
  try { localStorage.setItem(KEY_PF, JSON.stringify(lista)); } catch {}
}

export function perfilActivoLocal() {
  const id = (() => { try { return localStorage.getItem(KEY_ACT); } catch { return ""; } })();
  if (!id) return null;
  return leerPerfiles().find((p) => p.id === id) || null;
}

export function guardarEnLocal(perfil) {
  if (!perfil) return;
  const lista = leerPerfiles();
  const i = lista.findIndex((p) => p.id === perfil.id);
  if (i >= 0) lista[i] = perfil; else lista.push(perfil);
  escribirPerfiles(lista);
  try { localStorage.setItem(KEY_ACT, perfil.id); } catch {}
}

export function cerrarSesionLocal() {
  try { localStorage.removeItem(KEY_ACT); } catch {}
}

export function perfilInvitado() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(KEY_INVITADO) || "null"); } catch {}
  if (p && p.id) return p;
  return null;
}

export function guardarInvitado(perfil) {
  try { localStorage.setItem(KEY_INVITADO, JSON.stringify(perfil)); } catch {}
}

// ---------- puente con la nube ----------
// `public/firebase-config.js` (opcional) expone window.AURORA_FIREBASE.
// Si no existe o no tiene apiKey, la nube queda apagada y todo funciona local.
export function configNube() {
  const c = (typeof window !== "undefined" && window.AURORA_FIREBASE) || null;
  if (c && c.apiKey && c.projectId) return c;
  // El servidor puede inyectar la configuración desde variables de entorno
  // (FIREBASE_*): útil en el escritorio y para quien no quiere editar archivos.
  const m = (typeof window !== "undefined" && window.AURORA_SERVIDOR && window.AURORA_SERVIDOR.nube) || null;
  if (m && m.apiKey && m.projectId) return m;
  return null;
}

export const nubeDisponible = () => !!configNube();

let sdk = null;
let sdkCargando = null;

/**
 * Carga el SDK modular de Firebase desde CDN la primera vez que hace falta.
 * No se importa en el HTML para que la app siga arrancando sin internet.
 */
export async function cargarSDK() {
  if (!nubeDisponible()) throw new Error("La nube no está configurada");
  if (sdk) return sdk;
  if (sdkCargando) return sdkCargando;
  const v = configNube().sdkVersion || "10.12.2";
  const base = `https://www.gstatic.com/firebasejs/${v}/`;
  sdkCargando = (async () => {
    const [appMod, authMod, fsMod] = await Promise.all([
      import(base + "firebase-app.js"),
      import(base + "firebase-auth.js"),
      import(base + "firebase-firestore.js"),
    ]);
    const app = appMod.initializeApp(configNube());
    const auth = authMod.getAuth(app);
    // la sesión sobrevive a recargas: la app no debe volver al login
    try { await authMod.setPersistence(auth, authMod.browserLocalPersistence); } catch {}
    const db = fsMod.getFirestore(app);
    sdk = { app, auth, db, authMod, fsMod };
    return sdk;
  })();
  try {
    return await sdkCargando;
  } catch (e) {
    sdkCargando = null;
    throw new Error("No pude cargar Firebase. Revisa tu conexión o la configuración.");
  }
}

/** Traduce los códigos de error de Firebase a algo que se entienda. */
export function traducirError(e) {
  const c = String((e && (e.code || e.message)) || "");
  const tabla = {
    "auth/invalid-email": "Ese correo no parece válido.",
    "auth/missing-email": "Escribe tu correo.",
    "auth/user-disabled": "Esta cuenta está desactivada.",
    "auth/user-not-found": "No hay ninguna cuenta con esos datos.",
    "auth/wrong-password": "Contraseña incorrecta.",
    "auth/invalid-credential": "Usuario o contraseña incorrectos.",
    "auth/invalid-login-credentials": "Usuario o contraseña incorrectos.",
    "auth/email-already-in-use": "Ese correo ya tiene una cuenta. Inicia sesión.",
    "auth/weak-password": "La contraseña necesita al menos 6 caracteres.",
    "auth/too-many-requests": "Demasiados intentos. Espera un minuto y vuelve a probar.",
    "auth/popup-closed-by-user": "Cerraste la ventana de Google antes de terminar.",
    "auth/popup-blocked": "El navegador bloqueó la ventana de Google. Permite las ventanas emergentes.",
    "auth/cancelled-popup-request": "Se canceló el acceso con Google.",
    "auth/account-exists-with-different-credential": "Ese correo ya está registrado con otro método. Entra con el método original.",
    "auth/operation-not-allowed": "Ese método de acceso está desactivado en Firebase.",
    "auth/unauthorized-domain": "Este dominio no está autorizado en Firebase (Authentication → Settings → Dominios).",
    "auth/invalid-verification-code": "El código no es correcto.",
    "auth/code-expired": "El código caducó. Pide otro.",
    "auth/missing-verification-code": "Escribe el código que te llegó.",
    "auth/invalid-phone-number": "Escribe el número con prefijo internacional, por ejemplo +573001234567.",
    "auth/quota-exceeded": "Se agotaron los SMS de prueba de hoy.",
    "auth/network-request-failed": "Sin conexión con Firebase. Revisa internet.",
    "auth/internal-error": "Firebase devolvió un error interno. Inténtalo de nuevo.",
    "permission-denied": "Tu cuenta no tiene permiso para leer los datos. Revisa las reglas de Firestore.",
    unavailable: "Sin conexión con la nube. Se usará lo guardado en este equipo.",
  };
  for (const k of Object.keys(tabla)) if (c.includes(k)) return tabla[k];
  return c || "Algo salió mal. Inténtalo de nuevo.";
}

// ---------- perfil en Firestore ----------
// Ruta: cuarteles/{uid} — cada persona solo puede leer y escribir el suyo.
const COLECCION = "cuarteles";

export async function cargarPerfilNube(uid) {
  const s = await cargarSDK();
  const ref = s.fsMod.doc(s.db, COLECCION, uid);
  const snap = await s.fsMod.getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

export async function guardarPerfilNube(uid, perfil) {
  const s = await cargarSDK();
  const ref = s.fsMod.doc(s.db, COLECCION, uid);
  const datos = { ...perfil, actualizado: Date.now() };
  await s.fsMod.setDoc(ref, datos, { merge: true });
  return datos;
}

/** Perfil por defecto para una cuenta recién creada (sin asistente). */
export function perfilDesdeCuenta(user, extra = {}) {
  const squad = ESCUADRONES[0];
  const nombre = (extra.nombre || user.displayName || (user.email || "").split("@")[0] || "Comandante")
    .toString().trim().slice(0, 28);
  return {
    id: user.uid,
    uid: user.uid,
    correo: user.email || "",
    telefono: user.phoneNumber || "",
    metodo: extra.metodo || "nube",
    nombre,
    pin: "",
    creado: Date.now(),
    avatar: extra.avatar || { genero: "hombre", piel: "#e9bd93", pelo: "#151519", corte: "plato", uniforme: "#1b2740", acento: "#e8b923", barba: false, accesorio: "ninguno" },
    capitan: { genero: "hombre", piel: "#e9bd93", pelo: "#151519", corte: "plato", uniforme: "#1b2740", acento: "#e8b923", barba: false, accesorio: "ninguno", nombre: "ALMIRANTE" },
    base: { nombre: "BASE AURORA", lema: "SECTOR 7 · OPERATIVO", color: "#5ce1e6", emblema: "⚓" },
    escuadron: squad.id,
    agentes: squad.agentes.map((a) => ({ ...a })),
    agentesCustom: [],
    tutorialVisto: false,
    ...extra.campos,
  };
}

export function recordarNube(perfil) {
  try { localStorage.setItem(KEY_NUBE, JSON.stringify({ id: perfil.id, correo: perfil.correo || "", cuando: Date.now() })); } catch {}
}

export function olvidarNube() {
  try { localStorage.removeItem(KEY_NUBE); } catch {}
}

export function ultimaCuentaNube() {
  try { return JSON.parse(localStorage.getItem(KEY_NUBE) || "null"); } catch { return null; }
}
