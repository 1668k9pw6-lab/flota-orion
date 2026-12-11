// ===== ACCESO: PANTALLA DE ENTRADA =====
// Cinco maneras de entrar, todas en la misma tarjeta:
//   · Google (ventana emergente o redirección si el navegador la bloquea)
//   · Correo y contraseña (con enlace mágico como alternativa)
//   · Número de teléfono con código SMS
//   · Usuario y contraseña (se guarda como correo interno usuario@aurora.local)
//   · Invitado (sin cuenta, sin guardar nada)
// Si no hay Firebase configurado, las opciones de nube quedan visibles pero
// explican que falta configurar, y el modo local sigue funcionando.

import {
  nubeDisponible, cargarSDK, traducirError,
  cargarPerfilNube, guardarPerfilNube, perfilDesdeCuenta,
  recordarNube, ultimaCuentaNube, perfilActivoLocal, perfilInvitado,
  guardarEnLocal, guardarInvitado,
} from "./sesion.js";
import { ESCUADRONES } from "./perfil.js";
import { sonar } from "./audio.js";

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const DOMINIO_USUARIO = "@aurora.local";
const CLAVE_INVITADO = "aurora_invitado_v1";

const CSS = `
.acceso{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:16px;
  background:radial-gradient(circle at 50% 12%,#12283c 0,#070d16 58%,#04070d 100%);color:#dceaff;
  font-family:var(--sans,system-ui,sans-serif);overflow:auto}
.acceso[hidden]{display:none}
.ac-card{width:min(440px,100%);max-height:calc(100vh - 32px);overflow:auto;background:rgba(9,17,29,.97);
  border:1px solid #27405a;border-radius:18px;box-shadow:0 30px 90px #000b,0 0 0 1px #5ce1e614 inset;
  padding:24px 22px 18px;animation:acIn .35s cubic-bezier(.2,.8,.2,1)}
@keyframes acIn{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}
.ac-logo{font-size:34px;text-align:center;filter:drop-shadow(0 0 16px #5ce1e6aa)}
.ac-h1{text-align:center;font:600 19px/1.2 var(--sans,system-ui);letter-spacing:.14em;margin:10px 0 4px}
.ac-sub{text-align:center;font:10px var(--mono,monospace);color:#6f88a8;letter-spacing:.14em;margin-bottom:18px;text-transform:uppercase}
.ac-tabs{display:flex;gap:4px;background:#0b1524;border:1px solid #1e3247;border-radius:11px;padding:4px;margin-bottom:16px}
.ac-tab{flex:1;border:0;background:transparent;color:#7b96b5;font:600 10.5px var(--sans,system-ui);letter-spacing:.06em;
  padding:8px 4px;border-radius:8px;cursor:pointer;transition:.15s;white-space:nowrap}
.ac-tab:hover{color:#b9d3e8}
.ac-tab.on{background:#17324a;color:#eaf8ff;box-shadow:0 0 0 1px #5ce1e655 inset}
.ac-panel{display:none}
.ac-panel.on{display:block}
.ac-label{display:block;font:10px var(--mono,monospace);letter-spacing:.1em;color:#7b96b5;margin:10px 0 6px;text-transform:uppercase}
.ac-input{width:100%;box-sizing:border-box;background:#0b1524;border:1px solid #2a4661;border-radius:10px;
  padding:11px 12px;color:inherit;font:14px var(--sans,system-ui);outline:none;transition:.15s}
.ac-input:focus{border-color:#5ce1e6;box-shadow:0 0 0 3px #5ce1e622}
.ac-btn{width:100%;border:0;border-radius:10px;padding:12px 16px;cursor:pointer;margin-top:14px;
  font:600 12px var(--sans,system-ui);letter-spacing:.06em;
  background:linear-gradient(180deg,#7ee9ef,#31b6c4);color:#04141a;transition:.15s}
.ac-btn:hover{filter:brightness(1.08)}
.ac-btn:disabled{opacity:.55;cursor:progress}
.ac-btn.sec{background:#14263a;color:#b9d3e8;border:1px solid #2a4661}
.ac-btn.ghost{background:transparent;border:1px solid #2a4661;color:#9db8d4}
.ac-btn.google{background:#fff;color:#1f1f1f;display:flex;align-items:center;justify-content:center;gap:10px}
.ac-btn.google svg{width:18px;height:18px;flex:none}
.ac-link{display:block;width:100%;background:none;border:0;color:#7fc9df;font:11px var(--mono,monospace);
  text-align:center;margin-top:12px;cursor:pointer;letter-spacing:.04em}
.ac-link:hover{text-decoration:underline;color:#b6ecff}
.ac-msg{font:11px/1.5 var(--mono,monospace);text-align:center;min-height:17px;margin-top:10px;color:#8fb2cc}
.ac-msg.err{color:#ff8b8b}
.ac-msg.ok{color:#7ef0b6}
.ac-sep{display:flex;align-items:center;gap:10px;margin:16px 0 6px;color:#4f6b86;font:9px var(--mono,monospace);letter-spacing:.2em}
.ac-sep::before,.ac-sep::after{content:"";flex:1;height:1px;background:#1d3247}
.ac-nota{font:10px/1.6 var(--mono,monospace);color:#617b96;text-align:center;margin-top:14px}
.ac-badge{display:inline-block;font:9px var(--mono,monospace);letter-spacing:.08em;padding:3px 7px;border-radius:6px;
  border:1px solid #2a4661;color:#8fb2cc;margin:0 auto 12px;text-align:center}
.ac-badge.nube{border-color:#3ddc9744;color:#7ef0b6;background:#0d2a20}
.ac-badge.local{border-color:#e8b92344;color:#f0d37e;background:#2a2410}
.ac-perfiles{display:grid;gap:7px;margin-bottom:4px}
.ac-perfil{display:flex;align-items:center;gap:10px;padding:9px 11px;border:1px solid #223950;border-radius:11px;
  background:#0c1727;cursor:pointer;color:inherit;width:100%;text-align:left;transition:.15s}
.ac-perfil:hover{border-color:#5ce1e6aa;background:#12243a}
.ac-perfil b{display:block;font-size:13px}
.ac-perfil small{display:block;font:10px var(--mono,monospace);color:#6f88a8;margin-top:2px}
.ac-invitado{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:4px}
.ac-otp{display:flex;gap:6px;justify-content:center;margin-top:10px}
.ac-otp input{width:40px;height:46px;text-align:center;font:600 19px var(--mono,monospace);
  background:#0c1727;border:1px solid #2a4661;border-radius:9px;color:inherit}
.ac-otp input:focus{border-color:#5ce1e6;outline:none}
.ac-spin{display:inline-block;width:13px;height:13px;border:2px solid #04141a44;border-top-color:#04141a;
  border-radius:50%;animation:acSpin .7s linear infinite;vertical-align:-2px;margin-right:7px}
@keyframes acSpin{to{transform:rotate(360deg)}}
@media(max-width:480px){.ac-card{padding:18px 14px 14px}.ac-tab{font-size:9.5px;letter-spacing:0}.ac-otp input{width:34px;height:42px}}
`;

function inyectarCSS() {
  if (document.getElementById("accesoEstilos")) return;
  const s = document.createElement("style");
  s.id = "accesoEstilos";
  s.textContent = CSS;
  document.head.appendChild(s);
}

// ---------- estado ----------
let root = null;
let resolver = null;
let ocupado = false;
let perfilElegido = null;
let alElegir = null;

function aviso(texto, tipo = "") {
  const el = $("#acMsg");
  if (!el) return;
  el.textContent = texto || "";
  el.className = "ac-msg" + (tipo ? " " + tipo : "");
}

function bloquear(boton, on, texto = "…") {
  if (!boton) return;
  if (on) {
    boton.dataset.prev = boton.innerHTML;
    boton.innerHTML = `<span class="ac-spin"></span>${texto}`;
    boton.disabled = true;
  } else {
    if (boton.dataset.prev) boton.innerHTML = boton.dataset.prev;
    boton.disabled = false;
  }
}

function panel(nombre) {
  root.querySelectorAll(".ac-tab").forEach((b) => b.classList.toggle("on", b.dataset.panel === nombre));
  root.querySelectorAll(".ac-panel").forEach((p) => p.classList.toggle("on", p.dataset.panel === nombre));
  aviso("");
}

// ---------- plantilla ----------
function construir() {
  inyectarCSS();
  root = document.createElement("div");
  root.className = "acceso";
  root.id = "acceso";
  const nube = nubeDisponible();
  const ultimo = ultimaCuentaNube();
  root.innerHTML = `
  <div class="ac-card">
    <div class="ac-logo">⚓</div>
    <div class="ac-h1">BASE AURORA</div>
    <div class="ac-sub">Acceso al cuartel</div>
    <div style="text-align:center"><span class="ac-badge ${nube ? "nube" : "local"}">${nube ? "CUENTA EN LA NUBE · SINCRONIZADA" : "MODO LOCAL · SOLO ESTE EQUIPO"}</span></div>

    <div id="acLocal" ${nube ? "hidden" : ""}>
      <div class="ac-perfiles" id="acPerfiles"></div>
      <div class="ac-row" style="display:flex;gap:8px;margin-top:10px">
        <button class="ac-btn sec" id="acNuevoLocal" style="margin-top:0">+ CREAR PERFIL LOCAL</button>
      </div>
      ${nube ? "" : `
      <div class="ac-sep">O ENTRA SIN GUARDAR</div>
      <button class="ac-btn ghost" id="acInvitado">ENTRAR COMO INVITADO</button>
      <div class="ac-nota">Para entrar con Google, correo o teléfono desde cualquier equipo,
      configura Firebase en <b>public/firebase-config.js</b> (ver docs/FIREBASE.md).</div>`}
    </div>

    ${nube ? `
    <div id="acNube">
      ${ultimo && ultimo.correo ? `<div class="ac-nota" style="margin:0 0 8px">Última cuenta: <b>${esc(ultimo.correo)}</b></div>` : ""}
      <div class="ac-tabs">
        <button class="ac-tab on" data-panel="google">GOOGLE</button>
        <button class="ac-tab" data-panel="correo">CORREO</button>
        <button class="ac-tab" data-panel="telefono">TELÉFONO</button>
        <button class="ac-tab" data-panel="usuario">USUARIO</button>
      </div>

      <div class="ac-panel on" data-panel="google">
        <button class="ac-btn google" id="acGoogle">
          <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9.1h12.4c-.5 2.9-2.2 5.3-4.7 6.9l7.6 5.9c4.4-4.1 6.8-10.1 6.8-17.3z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-2.9-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.3 2.3-6.3 0-11.7-3.7-13.6-9.9l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
          CONTINUAR CON GOOGLE
        </button>
        <div class="ac-nota">Se abre una ventana segura de Google. Tu contraseña nunca pasa por esta base.</div>
      </div>

      <div class="ac-panel" data-panel="correo">
        <label class="ac-label">CORREO</label>
        <input class="ac-input" id="acCorreo" type="email" autocomplete="email" placeholder="tu@correo.com">
        <label class="ac-label">CONTRASEÑA</label>
        <input class="ac-input" id="acPass" type="password" autocomplete="current-password" placeholder="Mínimo 6 caracteres">
        <button class="ac-btn" id="acEntrarCorreo">ENTRAR</button>
        <button class="ac-btn sec" id="acCrearCorreo">CREAR CUENTA</button>
        <button class="ac-link" id="acMagico">Entrar sin contraseña (enlace al correo)</button>
      </div>

      <div class="ac-panel" data-panel="telefono">
        <label class="ac-label">NÚMERO CON PREFIJO</label>
        <input class="ac-input" id="acTel" type="tel" autocomplete="tel" placeholder="+57 300 123 4567">
        <button class="ac-btn" id="acEnviarSms">ENVIAR CÓDIGO</button>
        <div id="acOtpBox" hidden>
          <label class="ac-label">CÓDIGO DE 6 DÍGITOS</label>
          <div class="ac-otp" id="acOtp"></div>
          <button class="ac-btn" id="acVerificarSms">VERIFICAR Y ENTRAR</button>
          <button class="ac-link" id="acReenviarSms">Reenviar código</button>
        </div>
        <div class="ac-nota">Sin contraseña: te llega un código por SMS. En modo de prueba Firebase
        solo envía a números autorizados en la consola.</div>
      </div>

      <div class="ac-panel" data-panel="usuario">
        <label class="ac-label">USUARIO</label>
        <input class="ac-input" id="acUsuario" autocomplete="username" placeholder="Ej: orion" maxlength="24">
        <label class="ac-label">CONTRASEÑA</label>
        <input class="ac-input" id="acPassUsuario" type="password" autocomplete="current-password" placeholder="Mínimo 6 caracteres">
        <button class="ac-btn" id="acEntrarUsuario">ENTRAR</button>
        <button class="ac-btn sec" id="acCrearUsuario">CREAR CUENTA CON USUARIO</button>
        <div class="ac-nota">El usuario se guarda como <b>usuario@aurora.local</b> dentro de Firebase.</div>
      </div>

      <div class="ac-sep">O ENTRA SIN CUENTA</div>
      <button class="ac-btn ghost" id="acInvitado">ENTRAR COMO INVITADO</button>
    </div>` : ""}

    <div class="ac-msg" id="acMsg"></div>
  </div>`;
  document.body.appendChild(root);
  cablear();
  pintarPerfilesLocales();
}

function pintarPerfilesLocales() {
  const lista = $("#acPerfiles");
  if (!lista) return;
  lista.innerHTML = "";
  let perfiles = [];
  try { perfiles = JSON.parse(localStorage.getItem("aurora_perfiles_v2") || "[]"); } catch {}
  if (!Array.isArray(perfiles)) perfiles = [];
  if (!perfiles.length) {
    const d = document.createElement("div");
    d.className = "ac-nota";
    d.textContent = "Aún no hay perfiles en este equipo.";
    lista.appendChild(d);
    return;
  }
  for (const p of perfiles) {
    const b = document.createElement("button");
    b.className = "ac-perfil";
    b.innerHTML = `<span style="width:30px;height:30px;border-radius:8px;background:#12243a;display:grid;place-items:center">⚓</span>
      <span style="flex:1"><b>${esc(p.nombre)}</b><small>${esc(p.base?.nombre || "BASE AURORA")}${p.pin ? " · CON PIN" : ""}</small></span>`;
    b.onclick = () => {
      if (p.pin) { aviso("Este perfil tiene PIN. Ábrelo desde la pantalla de perfiles.", "err"); return; }
      terminar(p);
    };
    lista.appendChild(b);
  }
}

// ---------- flujo común ----------
async function terminar(perfil, { nube = false, guardar = true } = {}) {
  if (guardar) {
    guardarEnLocal(perfil);
    if (nube) recordarNube(perfil);
  }
  if (root) root.hidden = true;
  sonar("seleccion");
  perfilElegido = perfil;
  const r = resolver;
  resolver = null;
  if (r) r(perfil);
  // avisa a quien esté esperando (la app ya montada, al cambiar de perfil)
  if (alElegir) { try { alElegir(perfil); } catch {} }
}

/** Quien llama puede suscribirse para saber cuándo se elige un perfil. */
export function alEntrar(cb) { alElegir = cb; }

/** Perfil para un usuario de Firebase, creándolo la primera vez. */
async function perfilParaCuenta(user, metodo) {
  let guardado = null;
  try {
    guardado = await cargarPerfilNube(user.uid);
  } catch (e) {
    // sin permiso o sin red: seguimos con uno local para no bloquear la entrada
    console.warn("No pude leer el cuartel en la nube:", traducirError(e));
  }
  const base = guardado || perfilDesdeCuenta(user, { metodo });
  const perfil = { ...base, id: base.id || user.uid, uid: user.uid, correo: user.email || base.correo || "", metodo: base.metodo || metodo };
  if (!guardado) {
    try { await guardarPerfilNube(user.uid, perfil); } catch (e) { console.warn("No pude crear el cuartel:", traducirError(e)); }
  }
  return perfil;
}

async function conCuenta(metodo, boton, fn) {
  if (ocupado) return;
  ocupado = true;
  bloquear(boton, true, "CONECTANDO…");
  aviso("");
  try {
    const user = await fn();
    if (!user) throw new Error("No se pudo completar el acceso.");
    const perfil = await perfilParaCuenta(user, metodo);
    await terminar(perfil, { nube: true });
  } catch (e) {
    aviso(traducirError(e), "err");
  } finally {
    ocupado = false;
    bloquear(boton, false);
  }
}

// ---------- cableado ----------
function cablear() {
  root.querySelectorAll(".ac-tab").forEach((b) => (b.onclick = () => { sonar("click"); panel(b.dataset.panel); }));

  $("#acInvitado")?.addEventListener("click", () => {
    // invitado: se reutiliza el mismo perfil temporal para que no se pierda
    // la tripulación mientras la pestaña siga abierta
    let p = perfilInvitado();
    if (!p) {
      const sq = ESCUADRONES[0];
      p = {
        id: "invitado-" + Date.now().toString(36),
        nombre: "Invitado",
        invitado: true,
        pin: "",
        creado: Date.now(),
        avatar: { genero: "hombre", piel: "#e9bd93", pelo: "#151519", corte: "plato", uniforme: "#1b2740", acento: "#e8b923", barba: false, accesorio: "ninguno" },
        capitan: { genero: "hombre", piel: "#e9bd93", pelo: "#151519", corte: "plato", uniforme: "#1b2740", acento: "#e8b923", barba: false, accesorio: "ninguno", nombre: "ALMIRANTE" },
        base: { nombre: "BASE AURORA", lema: "MODO INVITADO", color: "#5ce1e6", emblema: "⚓" },
        escuadron: sq.id,
        agentes: sq.agentes.map((a) => ({ ...a })),
        agentesCustom: [],
        tutorialVisto: true,
      };
      guardarInvitado(p);
    }
    sonar("abrir");
    terminar(p, { guardar: false });
  });

  $("#acNuevoLocal")?.addEventListener("click", async () => {
    const { crearPerfilAsistente } = await import("./perfil.js");
    if (root) root.hidden = true;
    const nuevo = await crearPerfilAsistente();
    if (nuevo) await terminar(nuevo);
    else if (root) root.hidden = false; // canceló: se queda en el acceso
  });

  if (!nubeDisponible()) return;

  // ---- Google ----
  $("#acGoogle")?.addEventListener("click", async (ev) => {
    const boton = ev.currentTarget;
    if (ocupado) return;
    ocupado = true;
    bloquear(boton, true, "ABRIENDO GOOGLE…");
    aviso("");
    try {
      const { auth, authMod } = await cargarSDK();
      const prov = new authMod.GoogleAuthProvider();
      prov.setCustomParameters({ prompt: "select_account" });
      let cred;
      try {
        cred = await authMod.signInWithPopup(auth, prov);
      } catch (e) {
        const c = String(e.code || "");
        // ventana bloqueada o entorno embebido (APK/WebView): se usa redirección
        if (/popup-blocked|popup-closed-by-user|operation-not-supported|cancelled-popup-request/i.test(c)) {
          await authMod.signInWithRedirect(auth, prov);
          return;
        }
        throw e;
      }
      const perfil = await perfilParaCuenta(cred.user, "google");
      await terminar(perfil, { nube: true });
    } catch (e) {
      aviso(traducirError(e), "err");
    } finally {
      ocupado = false;
      bloquear(boton, false);
    }
  });

  // ---- correo ----
  $("#acEntrarCorreo")?.addEventListener("click", (ev) => {
    const correo = $("#acCorreo").value.trim();
    const pass = $("#acPass").value;
    if (!correo || !pass) return aviso("Escribe correo y contraseña.", "err");
    conCuenta("correo", ev.currentTarget, async () => {
      const { auth, authMod } = await cargarSDK();
      const r = await authMod.signInWithEmailAndPassword(auth, correo, pass);
      return r.user;
    });
  });

  $("#acCrearCorreo")?.addEventListener("click", (ev) => {
    const correo = $("#acCorreo").value.trim();
    const pass = $("#acPass").value;
    if (!correo || pass.length < 6) return aviso("Correo válido y contraseña de 6+ caracteres.", "err");
    conCuenta("correo", ev.currentTarget, async () => {
      const { auth, authMod } = await cargarSDK();
      const r = await authMod.createUserWithEmailAndPassword(auth, correo, pass);
      try { await authMod.updateProfile(r.user, { displayName: correo.split("@")[0] }); } catch {}
      return r.user;
    });
  });

  $("#acMagico")?.addEventListener("click", async (ev) => {
    const correo = $("#acCorreo").value.trim();
    if (!correo) return aviso("Escribe tu correo arriba y pulsa el enlace.", "err");
    const boton = ev.currentTarget;
    bloquear(boton, true, "ENVIANDO…");
    aviso("");
    try {
      const { auth, authMod } = await cargarSDK();
      const url = location.origin + location.pathname;
      await authMod.sendSignInLinkToEmail(auth, correo, {
        url,
        handleCodeInApp: true,
      });
      localStorage.setItem("aurora_magico_correo", correo);
      aviso("Te enviamos un enlace de acceso. Ábrelo desde este mismo navegador.", "ok");
    } catch (e) {
      aviso(traducirError(e), "err");
    } finally {
      bloquear(boton, false);
    }
  });

  // ---- teléfono ----
  let confirmaSms = null;
  $("#acEnviarSms")?.addEventListener("click", async (ev) => {
    const tel = $("#acTel").value.trim().replace(/[^\d+]/g, "");
    if (!/^\+\d{7,15}$/.test(tel)) return aviso("Usa el formato internacional, por ejemplo +573001234567.", "err");
    const boton = ev.currentTarget;
    bloquear(boton, true, "ENVIANDO SMS…");
    aviso("");
    try {
      const { auth, authMod } = await cargarSDK();
      const contenedor = $("#acOtp");
      contenedor.innerHTML = "";
      for (let i = 0; i < 6; i++) {
        const inp = document.createElement("input");
        inp.maxLength = 1;
        inp.inputMode = "numeric";
        inp.oninput = () => { if (inp.value) inp.nextElementSibling?.focus(); };
        inp.onkeydown = (e) => { if (e.key === "Backspace" && !inp.value) inp.previousElementSibling?.focus(); };
        contenedor.appendChild(inp);
      }
      confirmaSms = await authMod.signInWithPhoneNumber(auth, tel, window.recaptchaVerifier || undefined);
      $("#acOtpBox").hidden = false;
      contenedor.firstChild?.focus();
      aviso("Código enviado. Revisa tus mensajes.", "ok");
    } catch (e) {
      aviso(traducirError(e), "err");
    } finally {
      bloquear(boton, false);
    }
  });

  $("#acVerificarSms")?.addEventListener("click", async (ev) => {
    if (!confirmaSms) return aviso("Primero pide el código.", "err");
    const codigo = [...root.querySelectorAll("#acOtp input")].map((i) => i.value).join("");
    if (codigo.length !== 6) return aviso("El código tiene 6 dígitos.", "err");
    conCuenta("telefono", ev.currentTarget, async () => {
      const r = await confirmaSms.confirm(codigo);
      return r.user;
    });
  });

  $("#acReenviarSms")?.addEventListener("click", () => $("#acEnviarSms").click());

  // ---- usuario ----
  const aCorreo = (usuario) => `${String(usuario).trim().toLowerCase().replace(/[^a-z0-9._-]/g, "")}${DOMINIO_USUARIO}`;
  $("#acEntrarUsuario")?.addEventListener("click", (ev) => {
    const u = $("#acUsuario").value.trim();
    const p = $("#acPassUsuario").value;
    if (!u || !p) return aviso("Escribe usuario y contraseña.", "err");
    conCuenta("usuario", ev.currentTarget, async () => {
      const { auth, authMod } = await cargarSDK();
      const r = await authMod.signInWithEmailAndPassword(auth, aCorreo(u), p);
      return r.user;
    });
  });
  $("#acCrearUsuario")?.addEventListener("click", (ev) => {
    const u = $("#acUsuario").value.trim();
    const p = $("#acPassUsuario").value;
    if (!/^[a-zA-Z0-9._-]{3,24}$/.test(u)) return aviso("Usuario de 3 a 24 letras, números, punto o guion.", "err");
    if (p.length < 6) return aviso("Contraseña de 6+ caracteres.", "err");
    conCuenta("usuario", ev.currentTarget, async () => {
      const { auth, authMod } = await cargarSDK();
      const r = await authMod.createUserWithEmailAndPassword(auth, aCorreo(u), p);
      try { await authMod.updateProfile(r.user, { displayName: u }); } catch {}
      return r.user;
    });
  });
}

/**
 * Punto de entrada. Devuelve el perfil elegido, o null si hay que abrir el
 * asistente de creación (perfil local nuevo).
 */
export async function mostrarAcceso({ onCrear = null } = {}) {
  if (!root) construir();
  if (root.hidden) perfilElegido = null;

  // 1) ¿venimos de una redirección de Google?
  if (nubeDisponible()) {
    try {
      const { auth, authMod } = await cargarSDK();
      const redir = await authMod.getRedirectResult(auth).catch(() => null);
      if (redir?.user) {
        const perfil = await perfilParaCuenta(redir.user, "google");
        await terminar(perfil, { nube: true });
        return perfilElegido;
      }
      // 2) sesión ya abierta en la nube: se entra sin volver a pedir nada
      const actual = await new Promise((res) => {
        const fuera = setTimeout(() => res(null), 3500);
        const unsub = authMod.onAuthStateChanged(auth, (u) => { clearTimeout(fuera); unsub(); res(u); }, () => { clearTimeout(fuera); unsub(); res(null); });
      });
      if (actual) {
        const perfil = await perfilParaCuenta(actual, perfilActivoLocal()?.metodo || "nube");
        await terminar(perfil, { nube: true });
        return perfilElegido;
      }
    } catch (e) {
      console.warn("Nube no disponible, se usa el modo local:", traducirError(e));
      aviso(traducirError(e), "err");
    }
  }

  // 3) perfil local ya elegido, o sesión de invitado de esta pestaña
  const local = perfilActivoLocal();
  if (local) return local;
  const inv = perfilInvitado();
  if (inv) return inv;

  // 4) pantalla de acceso
  perfilElegido = null;
  root.hidden = false;
  pintarPerfilesLocales();
  if (!nubeDisponible()) root.querySelector(".ac-tabs")?.setAttribute("hidden", "");
  return new Promise((res) => { resolver = res; });
}
