// ===== ONBOARDING: API KEY + TUTORIAL =====
// Se muestra una sola vez, justo después de entrar con un perfil nuevo.
// Paso 1: el usuario pone su propia credencial de IA (no se comparte).
// Paso 2: recorrido por las funciones clave, con botón de omitir.
// Al terminar guarda `tutorialVisto` en el perfil para no volver a insistir.

const CLAVE = "aurora_onboarding_v1";

const PASOS = [
  {
    icono: "⌨",
    titulo: "BARRA DE TAREA",
    texto: "Abajo, escribe como en un chat de IA. Enter envía la misión a toda la flota.",
  },
  {
    icono: "＋",
    titulo: "ADJUNTAR EVIDENCIA",
    texto: "El botón ＋ añade fotos y documentos. La flota mira las fotos de verdad antes de trabajar.",
  },
  {
    icono: "⚓",
    titulo: "BUQUE Y AGENTES",
    texto: "Las salas del buque son los agentes. Clic en una sala para ver su bitácora y su rol.",
  },
  {
    icono: "◈",
    titulo: "TU PROPIA API",
    texto: "En Ajustes → API de IA pones tus claves. Nunca se suben a la web ni se comparten.",
  },
  {
    icono: "⌘",
    titulo: "COMANDANTE",
    texto: "Ctrl+Alt+O invoca al Comandante desde cualquier ventana. Sirve para enviar misiones sin abrir la base.",
  },
];

const CSS = `
.onb{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;
  padding:18px;background:rgba(2,7,13,.86);backdrop-filter:blur(5px);color:#dceaff;
  font-family:var(--sans,system-ui,sans-serif)}
.onb[hidden]{display:none}
.onb-card{width:min(470px,100%);max-height:calc(100vh - 36px);overflow:auto;background:#0a1422;
  border:1px solid #2b4762;border-radius:16px;padding:22px;
  box-shadow:0 26px 80px #000c,0 0 0 1px #5ce1e615 inset}
.onb-head{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.onb-logo{font-size:30px;filter:drop-shadow(0 0 12px #5ce1e6aa)}
.onb-h1{font:600 16px var(--sans,system-ui);letter-spacing:.12em}
.onb-sub{font:10px var(--mono,monospace);color:#7b96b5;letter-spacing:.1em;margin-top:2px}
.onb-pasos{display:flex;gap:5px;margin-bottom:16px}
.onb-pasos i{flex:1;height:3px;border-radius:2px;background:#20354c}
.onb-pasos i.on{background:#5ce1e6;box-shadow:0 0 8px #5ce1e6aa}
.onb-paso{background:#0e1c2e;border:1px solid #243d55;border-radius:12px;padding:18px;text-align:center;min-height:170px}
.onb-icono{font-size:34px;line-height:1;color:#5ce1e6;margin-bottom:12px}
.onb-titulo{font:700 12px var(--mono,monospace);letter-spacing:.14em;color:#ffc857;margin-bottom:8px}
.onb-texto{font:13px/1.6 var(--sans,system-ui);color:#c3d8ea}
.onb-label{display:block;font:10px var(--mono,monospace);letter-spacing:.1em;color:#7b96b5;margin:12px 0 6px;text-align:left}
.onb-input{width:100%;box-sizing:border-box;background:#08111d;border:1px solid #2a4661;border-radius:10px;
  padding:11px 12px;color:inherit;font:13px var(--mono,monospace);outline:none}
.onb-input:focus{border-color:#5ce1e6;box-shadow:0 0 0 3px #5ce1e622}
.onb-nota{font:10px/1.6 var(--mono,monospace);color:#7b96b5;text-align:left;margin-top:8px}
.onb-row{display:flex;gap:8px;margin-top:16px}
.onb-btn{flex:1;border:0;border-radius:10px;padding:11px 12px;cursor:pointer;
  font:600 11px var(--sans,system-ui);letter-spacing:.06em;
  background:linear-gradient(180deg,#7ee9ef,#31b6c4);color:#04141a}
.onb-btn:disabled{opacity:.5;cursor:progress}
.onb-btn.sec{background:#14263a;color:#b9d3e8;border:1px solid #2a4661}
.onb-msg{font:11px var(--mono,monospace);color:#ff9d9d;min-height:16px;margin-top:10px;text-align:center}
`;

let root = null;
let indice = 0;

function inyectar() {
  if (document.getElementById("onbEstilos")) return;
  const s = document.createElement("style");
  s.id = "onbEstilos";
  s.textContent = CSS;
  document.head.appendChild(s);
}

function yaVisto(perfil) {
  try {
    if (localStorage.getItem(CLAVE) === "1") return true;
    if (perfil && perfil.tutorialVisto) return true;
  } catch {}
  return false;
}

function marcarVisto(perfil) {
  try { localStorage.setItem(CLAVE, "1"); } catch {}
  try {
    if (perfil && perfil.id) {
      const lista = JSON.parse(localStorage.getItem("aurora_perfiles_v2") || "[]");
      const i = lista.findIndex((p) => p.id === perfil.id);
      if (i >= 0) { lista[i].tutorialVisto = true; localStorage.setItem("aurora_perfiles_v2", JSON.stringify(lista)); }
    }
  } catch {}
}

function api(ruta, opciones = {}) {
  const meta = window.AURORA_SERVIDOR || {};
  const sep = ruta.includes("?") ? "&" : "?";
  const partes = [];
  if (meta.token) partes.push(`token=${encodeURIComponent(meta.token)}`);
  const url = partes.length ? `${ruta}${sep}${partes.join("&")}` : ruta;
  return fetch(url, {
    ...opciones,
    headers: { "Content-Type": "application/json", ...(opciones.headers || {}) },
  }).then((r) => r.json());
}

function pintar() {
  const pasos = root.querySelector("#onbPasos");
  const cuerpo = root.querySelector("#onbCuerpo");
  pasos.innerHTML = PASOS.map((_, i) => `<i class="${i <= indice ? "on" : ""}"></i>`).join("");

  if (indice === 0) {
    cuerpo.innerHTML = `
      <div class="onb-icono">◈</div>
      <div class="onb-titulo">TU CREDENCIAL DE IA</div>
      <div class="onb-texto">La flota necesita una clave de IA propia. Pega una de OpenRouter (gratis en openrouter.ai) u otra compatible.</div>
      <label class="onb-label">CLAVE DE OPENROUTER</label>
      <input class="onb-input" id="onbClave" type="password" placeholder="sk-or-v1-…" autocomplete="off">
      <div class="onb-nota">Se guarda solo en este equipo, en el archivo de claves de la app. Puedes añadir más tarde en Ajustes → API de IA.</div>`;
  } else {
    const p = PASOS[indice - 1];
    cuerpo.innerHTML = `
      <div class="onb-icono">${p.icono}</div>
      <div class="onb-titulo">${p.titulo}</div>
      <div class="onb-texto">${p.texto}</div>`;
  }
}

function siguiente() {
  if (indice < PASOS.length) { indice++; pintar(); return; }
  cerrar(true);
}

function cerrar(completo) {
  marcarVisto(window.__onbPerfil);
  if (root) { root.remove(); root = null; }
  window.dispatchEvent(new CustomEvent("onboarding-fin", { detail: { completo } }));
}

/**
 * Mostrar el onboarding si el perfil es nuevo.
 * @param {object} perfil perfil ya elegido
 * @param {boolean} forzar true para volver a verlo desde Ajustes
 */
export async function mostrarOnboarding(perfil, forzar = false) {
  window.__onbPerfil = perfil;
  if (!forzar && yaVisto(perfil)) return false;
  // Si el servidor ya trae claves (las integradas para probar), no pedir otra.
  let indiceInicial = 0;
  try {
    const estado = await api("/api/proveedores");
    if (estado.configurado && estado.disponibles > 0) indiceInicial = 1;
  } catch {}
  inyectar();
  root = document.createElement("div");
  root.className = "onb";
  root.id = "onb";
  root.innerHTML = `
  <div class="onb-card">
    <div class="onb-head">
      <span class="onb-logo">⚓</span>
      <div><div class="onb-h1">BIENVENIDO A BASE AURORA</div>
      <div class="onb-sub">CONFIGURACIÓN INICIAL · ${PASOS.length} PASOS</div></div>
    </div>
    <div class="onb-pasos" id="onbPasos"></div>
    <div class="onb-paso" id="onbCuerpo"></div>
    <div class="onb-msg" id="onbMsg"></div>
    <div class="onb-row">
      <button class="onb-btn sec" id="onbSkip">OMITIR</button>
      <button class="onb-btn" id="onbNext">CONTINUAR</button>
    </div>
  </div>`;
  document.body.appendChild(root);
  indice = indiceInicial;
  pintar();

  root.querySelector("#onbSkip").onclick = () => cerrar(false);
  root.querySelector("#onbNext").onclick = async () => {
    const btn = root.querySelector("#onbNext");
    const msg = root.querySelector("#onbMsg");
    msg.textContent = "";
    if (indice === 0) {
      const clave = (root.querySelector("#onbClave")?.value || "").trim();
      if (!clave) { msg.textContent = "Pega una clave para continuar, o pulsa OMITIR."; return; }
      btn.disabled = true;
      msg.textContent = "Guardando la clave…";
      try {
        const r = await api("/api/proveedores", {
          method: "POST",
          body: JSON.stringify({ accion: "agregar", proveedor: "openrouter", clave, etiqueta: "clave del usuario" }),
        });
        if (r.ok === false) throw new Error(r.error || "no se pudo guardar");
      } catch (e) {
        btn.disabled = false;
        msg.textContent = "No pude guardarla: " + (e.message || "error");
        return;
      }
      btn.disabled = false;
    }
    siguiente();
  };
  return true;
}
