// ===== BASE AURORA — interfaz y coreografía =====
import { Base, SALAS, PUESTOS, ASIENTOS, PUNTOS, DESCRIPCION } from "./planta.js";
import { linea as voz, charla as vozCharla, suelta as vozSuelta } from "./voz.js";
import { canvasAvatar, canvasRetrato, AVATARES, registrarAvatar, fijarAvatar } from "./avatares.js";
import { sonar, activarAudio, audioOn, audioActivo } from "./audio.js";
import { prepararPerfil, perfil, aplicarPerfilTema, abrirPersonalizacion, cerrarSesion, crearPerfilAsistente } from "./perfil.js";
import { mostrarAcceso } from "./acceso.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// ---------- token ----------
const QS = new URLSearchParams(location.search);
const TOKEN_URL = QS.get("token") || "";
const SHARE_URL = QS.get("sharecode") || "";
// El servidor inyecta el token de la sesión en la página (window.AURORA_SERVIDOR).
// Es la fuente principal: así no se depende de lo que haya en localStorage y la
// app nunca se queda pidiendo credenciales en bucle.
const META = window.AURORA_SERVIDOR || {};
if (TOKEN_URL) localStorage.setItem("aurora_token", TOKEN_URL);
if (META.token) localStorage.setItem("aurora_token", META.token);
let TOKEN = META.token || TOKEN_URL || localStorage.getItem("aurora_token") || "";
// Si el escritorio lo indica, se avisa en pantalla de que no hay contraseña
if (META.escritorio) document.documentElement.dataset.escritorio = "1";

const COLORES = {
  almirante: "#e8b923",
  navegante: "#4fa3d1",
  ingeniero: "#7fb069",
  comunicaciones: "#c77dba",
  intendencia: "#e08e5f",
  vigia: "#e05f5f",
  hacker: "#4ff0a5",
};

const estado = {
  agentes: [],
  seleccionado: null,
  activos: new Set(),
  gasto: 0,
  tope: 0.05,
  mision: null,
  misionSeleccionada: null,
  origenMision: null,
  adjuntos: [],
  adjuntosDirectos: [],
  subtareas: [],
};

let motor = null;
let chats = {};
let esActual = null;
let timerMision = null;
let tInicio = 0;
let ajustes = { sonido: true, noche: false, lluvia: false, vidaAutonoma: true, velocidad: 1, permisos: "lectura", codigo: "off", capturas: true, informeGraficos: true };
let vidaTimers = [];
let vidaInterval = null;
let eventoInterval = null;

// ---------- API ----------
async function api(ruta, opciones = {}) {
  const sep = ruta.includes("?") ? "&" : "?";
  const partes = [];
  if (TOKEN) partes.push(`token=${encodeURIComponent(TOKEN)}`);
  if (SHARE_URL) partes.push(`sharecode=${encodeURIComponent(SHARE_URL)}`);
  const url = partes.length ? `${ruta}${sep}${partes.join("&")}` : ruta;
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...opciones });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "error del servidor");
  return data;
}

// da de alta en el motor los agentes creados desde cero en el asistente
async function crearAgentesDelPerfil(lista = []) {
  for (const a of lista) {
    try {
      await api("/api/agentes/contratar", {
        method: "POST",
        body: JSON.stringify({ nombre: a.nombre, rol: a.rol, especialidad: a.especialidad }),
      });
    } catch (e) {
      console.warn("No se pudo contratar", a.nombre, e.message);
    }
  }
}

// ---------- progresión de agentes ----------
const RANGOS_NIVEL = ["CADETE", "MARINERO", "CONTRAMAESTRE", "TENIENTE", "CAPITÁN", "COMODORO", "ALMIRANTE"];
const UMBRALES = [0, 300, 750, 1400, 2300, 3500, 5000, 7000];
const nivelesVistos = new Map();

function progresoAgente(a) {
  const m = Number(a.misiones || 0);
  const ev = a.evolucion || {};
  const vals = Object.values(ev).map(Number).filter((n) => Number.isFinite(n));
  const prom = vals.length ? vals.reduce((s, n) => s + n, 0) / vals.length : 0;
  const xp = Math.round(m * 120 + prom * 1.6);
  let lv = 0;
  while (lv + 1 < UMBRALES.length && xp >= UMBRALES[lv + 1]) lv++;
  const desde = UMBRALES[lv], hasta = UMBRALES[lv + 1] ?? desde + 2000;
  const pct = Math.max(0, Math.min(100, Math.round(((xp - desde) / (hasta - desde)) * 100)));
  return { xp, lv, rango: RANGOS_NIVEL[Math.min(lv, RANGOS_NIVEL.length - 1)], pct, desde, hasta };
}

// aplica nombres/roles/colores del perfil a la flota cargada del servidor
function aplicarPerfilAFlota() {
  const pf = perfil();
  if (!pf) return;
  for (const a of estado.agentes) {
    const ov = (pf.agentes || []).find((x) => x.id === a.id);
    if (ov) {
      a.nombre = ov.nombre;
      a.rol = ov.rol || a.rol;
      if (ov.color) COLORES[a.id] = ov.color;
    }
    const cap = pf.capitan;
    if (a.id === "almirante" && cap?.nombre) a.nombre = cap.nombre.toUpperCase();
    if (AVATARES[a.id]) {
      AVATARES[a.id].nombre = a.nombre;
      if (a.id === "almirante" && cap) {
        AVATARES[a.id].piel = cap.piel || AVATARES[a.id].piel;
        AVATARES[a.id].pelo = cap.pelo || AVATARES[a.id].pelo;
        AVATARES[a.id].uniforme = cap.uniforme || AVATARES[a.id].uniforme;
        AVATARES[a.id].franja = cap.acento || AVATARES[a.id].franja;
      }
    }
  }
  // el avatar del usuario también se usa en las burbujas de orden
  fijarAvatar("__usuario__", { ...(pf.avatar || {}), nombre: pf.nombre, rango: "Comandante" });
}

// ---------- boot ----------
const LINEAS = [
  "Iniciando motor isométrico 2.5D...",
  "Cargando buque de guerra y sala de reuniones central...",
  "Renderizando avatares de unidad...",
  "Montando puente, bóveda, máquinas y radio...",
  "Sincronizando con el comando central...",
  "BASE AURORA operativa.",
];

function boot() {
  const txt = $("#bootTxt");
  const fill = $("#bootFill");
  let i = 0;
  const paso = () => {
    if (i >= LINEAS.length) {
      setTimeout(async () => {
        $("#boot").style.display = "none";
        $("#app").classList.remove("off");
        // acceso: nube (Google, correo, teléfono, usuario) o perfil local
        try {
          let pf = await mostrarAcceso();
          if (!pf) {
            // se pidió crear un cuartel desde cero: asistente y espera
            pf = await crearPerfilAsistente();
            if (!pf) pf = perfil() || null;
          }
          await iniciar();
          // Configuración inicial: clave de IA propia + tutorial con opción de omitir.
          // No bloquea el uso de la base: corre después de que la flota ya arrancó.
          try {
            const { mostrarOnboarding } = await import("./onboarding.js");
            await mostrarOnboarding(pf);
          } catch (e) {
            console.warn("No pude mostrar el onboarding:", e);
          }
        } catch (e) {
          console.error("Fallo al entrar:", e);
          $("#sbText").textContent = "No pude abrir el cuartel: " + (e.message || e);
        }
      }, 320);
      return;
    }
    txt.textContent += "> " + LINEAS[i] + "\n";
    fill.style.width = ((i + 1) / LINEAS.length) * 100 + "%";
    sonar("escribir");
    i++;
    setTimeout(paso, 170 + Math.random() * 120);
  };
  paso();
}

// ---------- helpers ----------
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

let toastTimer;
function toast(txt) {
  const el = $("#toast");
  el.textContent = txt;
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("on"), 2600);
}

function nombreDe(id) {
  const a = estado.agentes.find((x) => x.id === id);
  return a ? a.nombre : String(id).toUpperCase();
}

// ---------- roster ----------
function renderRoster() {
  const el = $("#roster");
  el.innerHTML = "";
  // cabecera editorial "PERSONAL n/n" (la pinta premium.css con ::before)
  el.dataset.count = `${estado.agentes.length}/${estado.agentes.length}`;
  // comandante: quien da las órdenes (avatar del perfil)
  const pf = perfil();
  if (pf) {
    const yo = document.createElement("div");
    yo.className = "ru ru-comandante";
    yo.style.setProperty("--acc", pf.avatar?.acento || "#e8b923");
    yo.dataset.tip = `${pf.nombre} · Comandante · da las órdenes`;
    yo.appendChild(canvasAvatar("__usuario__", 20));
    const info = document.createElement("div");
    info.className = "rinfo";
    info.innerHTML = `<div class="rn">${esc(pf.nombre || "COMANDANTE")}</div><div class="rs">COMANDANTE</div>`;
    yo.appendChild(info);
    const dot = document.createElement("i");
    dot.className = "rd";
    yo.appendChild(dot);
    yo.onclick = () => abrirPersonalizacion(3);
    el.appendChild(yo);
  }
  for (const a of estado.agentes) {
    const d = document.createElement("div");
    const estadoCls = estado.activos.has(a.id) ? "busy" : "";
    d.className = "ru" + (estado.seleccionado === a.id ? " sel" : "") + (estadoCls ? " " + estadoCls : "");
    const sala = PUESTOS[a.id] ? SALAS[PUESTOS[a.id].sala] : null;
    d.style.setProperty("--acc", sala?.acento || COLORES[a.id] || "#3ED6FF");
    d.dataset.id = a.id;
    d.dataset.tip = `${a.nombre} · ${a.rol || sala?.nombre || "Agente"} · ${estado.activos.has(a.id) ? "ocupado" : "disponible"}`;

    d.appendChild(canvasAvatar(a.id, 20));

    const info = document.createElement("div");
    info.className = "rinfo";
    const pr = progresoAgente(a);
    info.innerHTML = `<div class="rn">${esc(a.nombre)} <em class="lvl">L${pr.lv + 1}</em></div>` +
      `<div class="rs">${esc(sala?.corto || a.rol || "—")}</div>`;
    d.appendChild(info);

    const dot = document.createElement("i");
    dot.className = "rd";
    d.appendChild(dot);

    d.addEventListener("click", () => seleccionar(a.id));
    el.appendChild(d);
  }
}

// ---------- selección ----------
function seleccionar(id) {
  const a = estado.agentes.find((x) => x.id === id);
  if (!a) return;
  estado.seleccionado = id;
  for (const e of motor.entidades) e.sel = e.id === id;
  const puesto = PUESTOS[id];
  motor.salaSel = puesto ? puesto.sala : null;

  $("#side").classList.add("on");
  motor.setPanel(true);
  $("#chatWho").textContent = "CANAL DIRECTO · " + a.nombre;
  $("#orden").placeholder = `Mensaje para ${a.nombre}...`;

  renderFicha(a);
  renderRoster();
  renderChat(id);
  sonar("seleccion");
}

function renderFicha(a) {
  const top = $("#fichaTop");
  top.innerHTML = "";
  top.appendChild(canvasRetrato(a.id, 104, 118));

  const info = document.createElement("div");
  info.className = "ficha-info";
  info.innerHTML = `
    <b style="color:${COLORES[a.id]}">${esc(a.nombre)}</b>
    <span class="rango">${esc(a.rango)}</span>
    <span class="rol">${esc(a.rol)}</span>
    <span class="sala">◈ ${esc(PUESTOS[a.id] ? SALAS[PUESTOS[a.id].sala].nombre : "—")}</span>`;
  top.appendChild(info);

  const pr = progresoAgente(a);
  const filas = [
    ["ESTADO", estado.activos.has(a.id) ? "EN OPERACIÓN" : "EN CUARTEL"],
    ["NIVEL", `${pr.lv + 1} · ${pr.rango}`],
    ["EXPERIENCIA", `${pr.xp} XP`],
    ["MODELO", a.modelo],
    ["MISIONES", a.misiones],
    ["MEMORIA", a.turnosMemoria + " turnos"],
    ["ÚLTIMA ACCIÓN", a.ultimaAccion],
  ];
  const body = $("#fichaDatos");
  body.innerHTML = "";
  for (const [k, v] of filas) {
    const r = document.createElement("div");
    r.className = "frow";
    r.innerHTML = `<span class="k">${k}</span><span class="v${String(v).length > 18 ? " sm" : ""}">${esc(v)}</span>`;
    body.appendChild(r);
  }

  // barra de experiencia en tiempo real
  const xpBar = document.createElement("div");
  xpBar.className = "xp-wrap";
  xpBar.innerHTML = `<div class="xp-top"><span>NIVEL ${pr.lv + 1} · ${esc(pr.rango)}</span>` +
    `<span>${pr.xp} / ${pr.hasta} XP</span></div>` +
    `<div class="xp-track"><i style="width:${pr.pct}%"></i></div>`;
  body.appendChild(xpBar);

  const hist = a.historia || AVATARES[a.id]?.historia || "";
  const lema = a.lema || AVATARES[a.id]?.lema || "";
  if (hist || lema) {
    const sec = document.createElement("div");
    sec.className = "ficha-seccion";
    sec.innerHTML = `<span class="fs-titulo">HISTORIA</span>
      <div class="fs-texto">${esc(hist || "Sin registro personal.")}</div>
      ${lema ? `<div class="fs-lema">“${esc(lema)}”</div>` : ""}`;
    body.appendChild(sec);
  }

  const rels = Object.entries(a.relaciones || {});
  if (rels.length) {
    const sec = document.createElement("div");
    sec.className = "ficha-seccion";
    sec.innerHTML = '<span class="fs-titulo">RELACIONES</span>';
    for (const [otro, r] of rels) {
      const fila = document.createElement("div");
      fila.className = "rel";
      const tipo = String(r.tipo || "neutro").toLowerCase();
      const cls = ["aliado", "tenso", "rival"].includes(tipo) ? tipo : "neutro";
      fila.innerHTML = `<span class="rel-nombre">${esc(nombreDe(otro))}</span>
        <span class="rel-tipo ${cls}">${esc(tipo.toUpperCase())}</span>
        <span class="rel-nota">${esc(r.nota || "")}</span>`;
      sec.appendChild(fila);
    }
    body.appendChild(sec);
  }

  const aprendizajes = (a.aprendizajes || []).slice(-3).reverse();
  if (aprendizajes.length || a.mejoraActual) {
    const sec = document.createElement("div");
    sec.className = "ficha-seccion";
    sec.innerHTML = '<span class="fs-titulo">MEMORIA DE MISIONES</span>';
    if (a.mejoraActual) {
      const act = document.createElement("div");
      act.className = "mejora-activa";
      act.textContent = "MEJORA ACTIVA: " + a.mejoraActual;
      sec.appendChild(act);
    }
    for (const ap of aprendizajes) {
      const fila = document.createElement("div");
      fila.className = "aprendizaje";
      fila.innerHTML = `<b>${esc(ap.mision || "—")}</b>
        <span>${esc(ap.leccion || "")}</span>
        <em>→ ${esc(ap.mejora || "")}</em>`;
      sec.appendChild(fila);
    }
    body.appendChild(sec);
  }
}

// ---------- chat ----------
function renderChat(id) {
  const log = $("#chatLog");
  log.innerHTML = "";
  const hist = chats[id] || [];
  if (!hist.length) {
    const d = document.createElement("div");
    d.className = "msg sys";
    d.textContent = "Canal abierto con " + nombreDe(id);
    log.appendChild(d);
  } else {
    for (const m of hist) log.appendChild(burbuja(m.role, m.text, m.meta));
  }
  log.scrollTop = log.scrollHeight;
}

function burbuja(role, texto, meta) {
  const d = document.createElement("div");
  d.className = "msg " + (role === "user" ? "u" : role === "system" ? "sys" : "a");
  d.innerHTML = esc(texto) + (meta ? `<span class="meta">${esc(meta)}</span>` : "");
  return d;
}

function agregarChat(id, role, texto, meta) {
  if (!chats[id]) chats[id] = [];
  chats[id].push({ role, text: texto, meta });
  if (chats[id].length > 60) chats[id] = chats[id].slice(-60);
  if (estado.seleccionado === id) {
    const log = $("#chatLog");
    const sys = log.querySelector(".msg.sys");
    if (sys) sys.remove();
    log.appendChild(burbuja(role, texto, meta));
    log.scrollTop = log.scrollHeight;
  }
}

// ---------- datos ----------
async function cargarFlota() {
  const d = await api("/api/flota");
  estado.agentes = d.agentes;
  for (const a of estado.agentes) {
    if (!AVATARES[a.id]) registrarAvatar(a.id, { nombre: a.nombre, color: a.color || COLORES[a.id] });
    if (!COLORES[a.id] && a.color) COLORES[a.id] = a.color;
  }
  // avisar de subidas de nivel ocurridas mientras la app estaba cerrada
  for (const a of estado.agentes) {
    const pr = progresoAgente(a);
    const antes = nivelesVistos.get(a.id);
    if (antes !== undefined && pr.lv > antes) toast(`${a.nombre} ha ascendido a ${pr.rango} · Nivel ${pr.lv + 1}`);
    nivelesVistos.set(a.id, pr.lv);
  }
  renderRoster();
  $("#hUni").textContent = estado.agentes.length;
  if (estado.seleccionado) {
    const a = estado.agentes.find((x) => x.id === estado.seleccionado);
    if (a) renderFicha(a);
  }
}

async function cargarGasto() {
  try {
    const d = await api("/api/gasto");
    estado.gasto = d.gasto.gastado;
    estado.tope = d.gasto.maximo;
    const gas = $("#hGas");
    if (gas) {
      gas.textContent = fmtDinero(estado.gasto);
      gas.className = estado.gasto > estado.tope * 0.8 ? "c-warn" : "";
    }
    if (d.cuota && d.cuota.agotada) {
      $("#sbText").textContent = "⚠ Cuota gratuita de modelos agotada. Se reinicia: " + d.cuota.reinicio;
      $("#sbText").className = "c-warn";
    } else if ($("#sbText").className === "c-warn") {
      $("#sbText").textContent = "En línea. Todos los sistemas operativos.";
      $("#sbText").className = "";
    }
    if (d.cuota && d.cuota.claves) {
      const el = $("#sbClaves");
      el.textContent = `◈ ${d.cuota.disponibles}/${d.cuota.claves} claves`;
      el.className = d.cuota.agotada ? "c-red" : d.cuota.disponibles < d.cuota.claves ? "c-warn" : "";
      el.title = "Claves de OpenRouter con cuota disponible";
    }
  } catch {}
}

async function cargarResumen() {
  try {
    const d = await api("/api/db/resumen");
    const mis = $("#hMis");
    if (mis) mis.textContent = d.resumen.total;
    $("#hExito").textContent = d.resumen.total ? d.resumen.tasa_exito + "%" : "—";
    $("#hExito").className = d.resumen.tasa_exito >= 70 ? "c-ok" : d.resumen.tasa_exito >= 40 ? "c-warn" : "c-red";
  } catch {}
}

function actualizarHud() {
  const act = $("#hAct");
  if (act) {
    act.textContent = estado.activos.size;
    act.className = estado.activos.size ? "c-ok" : "";
  }
}

function fmtDinero(v) {
  const n = Number(v) || 0;
  if (n >= 1000) return "$" + (n / 1000).toFixed(1) + "K";
  if (n >= 1) return "$" + n.toFixed(0);
  if (n >= 0.01) return "$" + n.toFixed(2);
  if (n > 0) return "$" + n.toFixed(4);
  return "$0";
}

// coste de modelo: valores muy pequeños, se muestran con más precisión
function fmtCosto(v) {
  const n = Number(v) || 0;
  if (n >= 0.01) return "$" + n.toFixed(3);
  if (n > 0) return "$" + n.toFixed(5);
  return "$0";
}

// ---------- tooltip de salas sobre el mapa ----------
function mostrarTipSala(salaId, cx, cy) {
  const tip = $("#mapTip");
  if (!tip) return;
  if (!salaId) {
    tip.classList.remove("on");
    return;
  }
  const s = SALAS[salaId];
  if (!s) { tip.classList.remove("on"); return; }
  const dentro = Object.entries(PUESTOS).filter(([, p]) => p.sala === salaId);
  const nombres = dentro.map(([id]) => estado.agentes.find((a) => a.id === id)?.nombre || id);
  const estadoTxt = dentro.length
    ? dentro.map(([id]) => {
        const a = estado.agentes.find((x) => x.id === id);
        const st = estado.activos.has(id) ? "ocupado" : "disponible";
        return `${a?.nombre || id} (${st})`;
      }).join(", ")
    : "sin agente asignado";
  tip.innerHTML = `<b style="color:${s.acento}">${esc(s.nombre)}</b>
    <span>${esc(DESCRIPCION[salaId] || "")}</span>
    <em>${esc(estadoTxt)}</em>
    ${nombres.length ? `<span style="margin-top:3px;color:var(--dim)">${esc(nombres.join(", "))}</span>` : ""}`;
  const stage = cv.getBoundingClientRect();
  const st = stage.getBoundingClientRect();
  const x = cx - st.left + 14;
  const y = cy - st.top + 14;
  tip.style.left = Math.min(x, st.width - 250) + "px";
  tip.style.top = Math.min(y, st.height - 90) + "px";
  tip.classList.add("on");
}

// ---------- adjuntos, subtareas, flujo y contratación ----------
function comprimirImagen(file, maxLado = 1400, calidad = 0.84) {
  return new Promise((res) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.width, h = img.height;
        const esc = Math.min(1, maxLado / Math.max(w, h));
        w = Math.max(1, Math.round(w * esc));
        h = Math.max(1, Math.round(h * esc));
        const cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        res({ datos: cv.toDataURL("image/jpeg", calidad), nombre: file.name.replace(/\.[^.]+$/, "") + ".jpg", tipo: "image/jpeg" });
      } catch {
        URL.revokeObjectURL(url);
        res(null);
      }
    };
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.src = url;
  });
}

async function leerArchivos(input) {
  const lista = [...(input.files || [])].slice(0, 8);
  const out = [];
  for (const f of lista) {
    if (f.size > 12 * 1024 * 1024) { toast("Archivo muy grande (máx 12 MB): " + f.name); continue; }
    if (/^image\//i.test(f.type)) {
      const c = await comprimirImagen(f);
      if (c) out.push({ nombre: c.nombre, tipo: c.tipo, datos: c.datos });
      continue;
    }
    const datos = await new Promise((res) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result || ""));
      r.onerror = () => res("");
      r.readAsDataURL(f);
    });
    if (datos) out.push({ nombre: f.name, tipo: f.type || "application/octet-stream", datos });
  }
  return out;
}

async function seleccionarAdjuntos(input, clave, contenedor) {
  const nuevos = await leerArchivos(input);
  if (!nuevos.length) return;
  estado[clave] = [...estado[clave], ...nuevos].slice(0, 8);
  input.value = "";
  renderAdjuntos(clave, contenedor);
  sonar("subir");
}

function renderAdjuntos(clave, contenedor) {
  const el = $(contenedor);
  if (!el) return;
  el.innerHTML = "";
  estado[clave].forEach((a, i) => {
    const chip = document.createElement("span");
    chip.className = "adj-chip";
    const nom = document.createElement("span");
    nom.textContent = "▤ " + a.nombre;
    const x = document.createElement("b");
    x.textContent = "×";
    x.title = "Quitar";
    x.onclick = () => { estado[clave] = estado[clave].filter((_, j) => j !== i); renderAdjuntos(clave, contenedor); };
    chip.appendChild(nom);
    chip.appendChild(x);
    el.appendChild(chip);
  });
}

function renderSubtareas() {
  const el = $("#subLista");
  if (!el) return;
  el.innerHTML = "";
  estado.subtareas.forEach((s, i) => {
    const row = document.createElement("div");
    row.className = "sub-row";
    const n = document.createElement("span");
    n.className = "sub-n";
    n.textContent = String(i + 1).padStart(2, "0");
    const inp = document.createElement("input");
    inp.value = s.titulo || "";
    inp.placeholder = "Qué debe hacer este paso";
    inp.maxLength = 180;
    inp.oninput = () => { s.titulo = inp.value; };
    const sel = document.createElement("select");
    sel.className = "sub-agente";
    const opAuto = document.createElement("option");
    opAuto.value = "";
    opAuto.textContent = "AUTO";
    sel.appendChild(opAuto);
    for (const a of estado.agentes) {
      const op = document.createElement("option");
      op.value = a.id;
      op.textContent = a.nombre;
      if (s.agente === a.id) op.selected = true;
      sel.appendChild(op);
    }
    sel.onchange = () => { s.agente = sel.value || null; };
    const del = document.createElement("button");
    del.className = "mini";
    del.textContent = "×";
    del.onclick = () => { estado.subtareas = estado.subtareas.filter((_, j) => j !== i); renderSubtareas(); sonar("cerrar"); };
    row.append(n, inp, sel, del);
    el.appendChild(row);
  });
}

function agregarSubtarea() {
  if (estado.subtareas.length >= 12) { toast("Máximo 12 subtareas"); return; }
  estado.subtareas.push({ titulo: "", agente: null });
  renderSubtareas();
  const inputs = $("#subLista")?.querySelectorAll("input");
  inputs?.[inputs.length - 1]?.focus();
  sonar("tarea");
}

const FLUJO_FASES = { plan: 1, convocar: 2, trabajar: 3, traspaso: 4, informe: 5 };
function marcarFlujo(fase) {
  const n = FLUJO_FASES[fase] || 0;
  $$("#flujoMision span").forEach((s) => {
    const k = FLUJO_FASES[s.dataset.f] || 0;
    s.classList.toggle("on", k === n);
    s.classList.toggle("done", n > 0 && k < n);
  });
}

async function prepararMisionActual(texto, origen = null, archivos = estado.adjuntos, subtareas = estado.subtareas) {
  const subs = subtareas.filter((s) => s.titulo && s.titulo.trim());
  if (!archivos.length && !subs.length) return "";
  try {
    const d = await api("/api/mision-preparar", {
      method: "POST",
      body: JSON.stringify({
        mision: texto,
        origen,
        archivos,
        subtareas: subs,
      }),
    });
    return d.token || "";
  } catch (e) {
    toast("No se pudieron subir los adjuntos: " + e.message);
    return "";
  }
}

async function contratarAgente() {
  const nombre = $("#contratarNombre").value.trim();
  const rol = $("#contratarRol").value.trim();
  const esp = $("#contratarEsp").value.trim();
  if (!nombre) { toast("Escribe un nombre"); return; }
  const btn = $("#bContratarConfirmar");
  btn.disabled = true;
  try {
    const d = await api("/api/agentes/contratar", {
      method: "POST",
      body: JSON.stringify({ nombre, rol, especialidad: esp }),
    });
    const a = d.agente;
    registrarAvatar(a.id, { nombre: a.nombre, color: a.color });
    COLORES[a.id] = a.color || "#4fa3d1";
    await cargarFlota();
    const p = { x: 12.5 + Math.random() * 16, y: 15 + Math.random() * 12, sala: "reunion" };
    motor.agregarEntidad({
      id: a.id, nombre: a.nombre, color: COLORES[a.id], gx: p.x, gy: p.y, sala: p.sala,
      ruta: [], destino: 0, velocidad: 2.3 + Math.random() * 0.4, activo: false,
      sel: false, frame: 0, dir: "down", fase: Math.random() * 6.28, caminando: false, pausa: 0,
    });
    $("#modalContratar").classList.remove("on");
    $("#contratarNombre").value = "";
    $("#contratarRol").value = "";
    $("#contratarEsp").value = "";
    motor.centrarAgente(a.id);
    toast(a.nombre + " se unió a la tripulación");
    sonar("contratar");
  } catch (e) {
    toast("Error: " + e.message);
    sonar("fallo");
  } finally {
    btn.disabled = false;
  }
}

// ---------- eventos aleatorios de inmersión ----------
const EVENTOS = [
  { t: "Contacto borroso en el horizonte. El Vigía ajusta los binoculares.", who: "vigia", s: "alarma" },
  { t: "Lluvia repentina sobre la cubierta.", who: null, s: "lluvia", lluvia: true },
  { t: "Vibración extraña en la sala de máquinas.", who: "ingeniero", s: "evento" },
  { t: "Llega un paquete de suministros. Intendencia lo registra.", who: "intendencia", s: "entregado" },
  { t: "Interferencia breve en la radio: alguien intenta contactar.", who: "comunicaciones", s: "evento" },
  { t: "Corriente fuerte a estribor. El Navegante corrige el rumbo.", who: "navegante", s: "seleccion" },
  { t: "El Hacker detecta un puerto abierto en la red del buque.", who: "hacker", s: "evento" },
  { t: "Cambio de turno. Suena la campana en el puente.", who: "almirante", s: "convocatoria" },
  { t: "Alguien dejó café caliente en la sala de reuniones.", who: null, s: "comer" },
];

function dispararEvento() {
  if (!enVida()) return;
  const ev = EVENTOS[Math.floor(Math.random() * EVENTOS.length)];
  if (ev.lluvia && !ajustes.lluvia) {
    ajustes.lluvia = true;
    motor.setLluvia(true);
    $("#bLluvia")?.classList.add("on");
    tVida(() => {
      ajustes.lluvia = false;
      motor.setLluvia(false);
      $("#bLluvia")?.classList.remove("on");
    }, 45000);
  }
  if (ev.who && motor.entidades.some((e) => e.id === ev.who)) motor.decir(ev.who, ev.t, 7000);
  agregarEquipo("SISTEMA", ev.t, "evento");
  $("#sbText").textContent = "EVENTO: " + ev.t;
  sonar(ev.s || "evento");
  toast(ev.t.slice(0, 72));
  tVida(() => { if (enVida()) $("#sbText").textContent = "En línea. Todos los sistemas operativos."; }, 9000);
}

function programarEventos() {
  clearInterval(eventoInterval);
  eventoInterval = setInterval(() => {
    if (enVida() && Math.random() < 0.35) dispararEvento();
  }, 22000 / Math.max(0.5, Number(ajustes.velocidad) || 1));
}

// ---------- enviar orden directa ----------
async function enviar() {
  const texto = $("#orden").value.trim();
  const id = estado.seleccionado;
  if (!texto || !id) return;

  const a = estado.agentes.find((x) => x.id === id);
  $("#orden").value = "";
  $("#bEnviar").disabled = true;
  estado.activos.add(id);
  motor.activar(id, true);
  motor.decir(id, voz(id, "recibido", { tarea: "procesando" }), 6000);
  renderRoster();
  actualizarHud();

  agregarChat(id, "user", texto);

  const log = $("#chatLog");
  const tmp = document.createElement("div");
  tmp.className = "msg a typing";
  tmp.textContent = "procesando";
  log.appendChild(tmp);
  log.scrollTop = log.scrollHeight;

  $("#sbText").textContent = `${a.nombre} procesando...`;
  sonar("click");

  try {
    const prepDirecto = estado.adjuntosDirectos.length
    ? await prepararMisionActual(texto, null, estado.adjuntosDirectos, [])
    : "";
    const d = await api("/api/ejecutar", {
      method: "POST",
      body: JSON.stringify({ agente: id, encargo: texto, prep: prepDirecto }),
    });
    tmp.remove();
    agregarChat(id, "assistant", d.respuesta,
      `${d.modelo} · ${d.tokens} tok · ${(d.ms / 1000).toFixed(1)}s · ${fmtCosto(d.costo || 0)}`);
    motor.decir(id, primeraLineaUtil(d.respuesta), 9000);
    $("#sbText").textContent = "En línea.";
    sonar("entregado");
    await cargarFlota();
    await cargarGasto();
    await cargarResumen();
  } catch (e) {
    tmp.remove();
    agregarChat(id, "assistant", "FALLO: " + e.message, null);
    $("#sbText").textContent = "Fallo en la operación.";
    sonar("fallo");
    toast("Error: " + e.message);
  } finally {
    estado.activos.delete(id);
    motor.activar(id, false);
    if (estado.adjuntosDirectos.length) {
      estado.adjuntosDirectos = [];
      renderAdjuntos("adjuntosDirectos", "#adjDirectosLista");
    }
    renderRoster();
    actualizarHud();
    $("#bEnviar").disabled = false;
    $("#orden").focus();
  }
}

// ---------- centro de misiones ----------
function chipMision(estadoTxt) {
  const el = $("#mandoEstado");
  const mapa = {
    planificando: ["PLANIFICANDO", "run"],
    en_curso: ["EN CURSO", "run"],
    consolidando: ["CONSOLIDANDO", "run"],
    completada: ["COMPLETADA", "ok"],
    parcial: ["PARCIAL", "warn"],
    fallida: ["FALLIDA", "err"],
    espera: ["EN ESPERA", ""],
  };
  const [txt, cls] = mapa[estadoTxt] || ["EN ESPERA", ""];
  el.textContent = txt;
  el.className = "chip " + cls;
  // borde animado mientras la misión está viva
  const viva = ["planificando", "en_curso", "consolidando"].includes(estadoTxt);
  $("#mando")?.classList.toggle("activo", viva);
}

function pintarPasos() {
  const cont = $("#mandoPasos");
  cont.innerHTML = "";
  const m = estado.mision;
  if (!m || !m.pasos.length) return;
  for (const p of m.pasos) {
    const d = document.createElement("div");
    d.className = "paso " + (p.estado === "entregado" ? "ok" : p.estado === "fallido" ? "err" : p.estado === "en_curso" ? "run" : "");
    d.innerHTML = `<i></i>${esc(p.nombre)}`;
    cont.appendChild(d);
  }
  const ok = m.pasos.filter((p) => p.estado === "entregado").length;
  $("#mandoBar").style.width = (ok / m.pasos.length) * 100 + "%";
}

function nuevoPanelMision() {
  estado.mision = { id: "—", estado: "planificando", pasos: [], objetivo: "El comando analiza la misión..." };
  $("#mandoId").textContent = "—";
  $("#mandoObj").textContent = "El comando analiza la misión...";
  $("#mandoBar").style.width = "0%";
  $("#mandoPasos").innerHTML = "";
  $("#mandoVer").textContent = "—";
  chipMision("planificando");
  tInicio = Date.now();
  clearInterval(timerMision);
  timerMision = setInterval(() => {
    const s = Math.floor((Date.now() - tInicio) / 1000);
    $("#mandoTiempo").textContent =
      String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }, 500);
}

// ---------- misión ----------
function abrirNuevaMision(mantenerOrigen = false) {
  if (!mantenerOrigen) estado.origenMision = null;
  $("#misionTexto").value = "";
  estado.adjuntos = [];
  estado.subtareas = [];
  renderAdjuntos("adjuntos", "#misionAdjLista");
  renderSubtareas();
  $("#modalNueva").classList.add("on");
  setTimeout(() => $("#misionTexto").focus(), 80);
  sonar("abrir");
}

async function abrirContinuacion() {
  const id = estado.misionSeleccionada;
  if (!id) {
    toast("Selecciona una misión del historial");
    return;
  }
  $("#modalHistorial").classList.remove("on");
  abrirNuevaMision(true);
  const campo = $("#misionTexto");
  campo.value = "Generando propuesta desde el informe anterior...";
  $("#bDespachar").disabled = true;
  estado.origenMision = id;
  try {
    const d = await api("/api/continuacion?id=" + encodeURIComponent(id));
    campo.value = d.sugerencia.trim();
    toast("Propuesta lista. Revísala y despacha.");
    sonar("exito");
  } catch (e) {
    campo.value = `CONTINUACIÓN DE ${id}: revisa el informe anterior y ejecuta el siguiente paso pendiente.`;
    toast("Propuesta base lista: " + e.message);
    sonar("fallo");
  } finally {
    $("#bDespachar").disabled = false;
    campo.focus();
  }
}

function abrirTab(nombre) {
  const mapa = { ficha: "Ficha", canal: "Canal", equipo: "Equipo" };
  const id = mapa[nombre] || "Ficha";
  $$(".tab").forEach((x) => x.classList.toggle("on", x.dataset.tab === nombre));
  $$(".tab-pane").forEach((p) => p.classList.remove("on"));
  $("#pane" + id)?.classList.add("on");
  $("#side").classList.add("on");
  if (motor) motor.setPanel(true);
}

async function despacharMision() {
  const texto = $("#misionTexto").value.trim();
  if (!texto) {
    toast("Escribe la misión primero");
    return;
  }
  const btn = $("#bDespachar");
  btn.disabled = true;
  const origenActual = estado.origenMision;
  const prep = await prepararMisionActual(texto, origenActual);
  btn.disabled = false;
  $("#modalNueva").classList.remove("on");
  sonar("alarma");
  abrirTab("canal");

  if (esActual) {
    esActual.close();
    esActual = null;
  }

  // limpiar canal
  $("#cLog").innerHTML = "";
  canalLinea("SISTEMA", "Misión despachada al comando.", "orden", "#68798f");

  $("#cbEnviar")?.setAttribute("disabled", "1");
  $("#mando").classList.remove("min");
  nuevoPanelMision();
  $$("#flujoMision span").forEach((s) => s.classList.remove("on", "done"));
  marcarFlujo("plan");
  if (origenActual) {
    $("#mandoObj").textContent = `Continuación de ${origenActual}. El comando revisa el informe anterior...`;
  }

  // todos a cero
  limpiarVida();
  for (const e of motor.entidades) e.activo = false;
  estado.activos.clear();
  renderRoster();
  actualizarHud();

  // el almirante va a la cabecera de la mesa y el comandante le entrega el sobre
  motor.moverA("almirante", ASIENTOS[0].x, ASIENTOS[0].y);
  motor.decir("almirante", voz("almirante", "convocado"), 6000);
  prepararEntregaMision();
  $("#sbText").textContent = "Misión en curso...";

  const origenParam = origenActual ? `&origen=${encodeURIComponent(origenActual)}` : "";
  const prepParam = prep ? `&prep=${encodeURIComponent(prep)}` : "";
  const url = `/api/mision-stream?mision=${encodeURIComponent(texto)}&token=${encodeURIComponent(TOKEN)}${SHARE_URL ? `&sharecode=${encodeURIComponent(SHARE_URL)}` : ""}${origenParam}${prepParam}`;
  estado.origenMision = null;
  estado.adjuntos = [];
  estado.subtareas = [];
  const es = new EventSource(url);
  esActual = es;

  es.onmessage = (ev) => {
    let d;
    try {
      d = JSON.parse(ev.data);
    } catch {
      return;
    }
    manejarEvento(d);
  };

  es.onerror = () => {
    if (esActual !== es) return;
    chipMision("fallida");
    canalLinea("SISTEMA", "Se perdió la conexión con el comando.", "", "#e85555");
    $("#sbText").textContent = "Se perdió la conexión.";
    sonar("fallo");
    es.close();
    esActual = null;
    $("#cbEnviar")?.removeAttribute("disabled");
  };
}

function manejarEvento(d) {
  switch (d.tipo) {
    case "inicio": {
      estado.mision.id = d.id;
      $("#mandoId").textContent = d.id;
      canalLinea("COMANDO", `Misión ${d.id} registrada en la base de datos.`, "orden", "#e8b923");
      break;
    }

    case "contexto": {
      canalLinea("COMANDO", d.texto, "orden", "#3fd0c9");
      $("#mandoObj").textContent = d.texto;
      break;
    }

    case "memoria": {
      canalLinea(nombreDe(d.agente), `MEMORIA: ${d.leccion} · Mejora: ${d.mejora}`, "orden", COLORES[d.agente] || "#c77dba");
      motor.decir(d.agente, `Aprendí: ${d.leccion}`, 6500);
      agregarChat(d.agente, "assistant", `Bitácora: ${d.leccion}\nMejora: ${d.mejora}`, null);
      cargarFlota().catch(() => {});
      break;
    }

    case "fase": {
      chipMision(d.fase === "consolidando" ? "consolidando" : "planificando");
      $("#mandoObj").textContent = d.texto;
      if (d.fase === "consolidando") {
        motor.activar("almirante", true);
        motor.moverA("almirante", ASIENTOS[0].x, ASIENTOS[0].y);
        motor.decir("almirante", voz("almirante", "entrega"), 7000);
      }
      break;
    }

    case "plan": {
      canalBloque("PLAN DEL COMANDO", d.texto, "plan", metaTexto(d.meta));
      if (d.objetivo) $("#mandoObj").textContent = d.objetivo;
      motor.decir("almirante", d.objetivo || primeraLineaUtil(d.texto), 8000);
      break;
    }

    case "asignados": {
      canalLinea("COMANDO", "Convocados: " + d.nombres.join(" · "), "orden", "#e8b923");
      marcarFlujo("convocar");
      sonar("convocatoria");
      estado.mision.pasos = d.pasos.map((p) => ({ n: p.n, agente: p.agente, nombre: p.nombre, estado: "pendiente" }));
      pintarPasos();

      d.ids.forEach((id, i) => {
        estado.activos.add(id);
        const silla = ASIENTOS[(i + 1) % ASIENTOS.length];
        motor.moverA(id, silla.x, silla.y);
        setTimeout(() => motor.decir(id, voz(id, "convocado"), 2600), 300 + i * 260);
      });
      // la cámara enseña al comandante, al capitán y a los convocados
      motor.enfocar(["__usuario__", "almirante", ...d.ids], 6800);
      renderRoster();
      actualizarHud();
      break;
    }

    case "recibe": {
      canalLinea(nombreDe(d.de), d.texto.replace(nombreDe(d.de) + " → ", ""), "orden", COLORES[d.de]);
      motor.activar(d.a, true);
      motor.expresar(d.a, "pensativo", 2400);
      motor.decir(d.a, voz(d.a, "recibido", { tarea: d.tarea }), 7000);
      motor.enlace(d.de, d.a, 2800);
      sonar("traspaso");
      marcarFlujo("trabajar");
      marcarPaso(d.paso, "en_curso");
      break;
    }

    case "entrega": {
      canalLinea(nombreDe(d.agente), d.texto, "entrega", COLORES[d.agente] || "#3fd0c9");
      if (d.meta) canalMeta(metaTexto(d.meta));
      motor.expresar(d.agente, "contento", 3000);
      motor.decir(d.agente, primeraLineaUtil(d.texto), 9000);
      agregarChat(d.agente, "assistant", d.texto, metaTexto(d.meta));
      sonar("entregado");
      marcarPaso(d.paso, "entregado");
      motor.activar(d.agente, false);
      // vuelve a su cuartel a "ejecutar"
      const puesto = PUESTOS[d.agente];
      if (puesto) setTimeout(() => motor.moverA(d.agente, puesto.x, puesto.y), 1400);
      break;
    }

    case "fallo": {
      canalLinea(nombreDe(d.agente), "FALLÓ: " + d.mensaje, "", "#e85555");
      sonar("fallo");
      marcarPaso(d.paso, "fallido");
      motor.activar(d.agente, false);
      motor.expresar(d.agente, "triste", 3500);
      motor.decir(d.agente, voz(d.agente, "fallo"), 6000);
      break;
    }

    case "traspaso": {
      canalTraspaso(d.de, d.a, d.resumen);
      motor.enlace(d.de, d.a, 3000);
      motor.decir(d.de, voz(d.de, "entrega"), 3500);
      marcarFlujo("traspaso");
      break;
    }

    case "informe": {
      marcarFlujo("informe");
      // el modo fácil escucha este evento para mostrar el informe en palabras simples
      window.dispatchEvent(new CustomEvent("aurora:informe", { detail: { texto: d.texto, veredicto: d.veredicto || "" } }));
      canalInforme(d.texto, metaTexto(d.meta));
      agregarChat("almirante", "assistant", d.texto, metaTexto(d.meta));
      motor.expresar("almirante", d.veredicto === "fallida" ? "serio" : "contento", 4000);
      motor.decir("almirante", primeraLineaUtil(d.texto), 10000);
      $("#mandoVer").textContent = "VEREDICTO: " + (d.veredicto || "—");
      break;
    }

    case "fin": {
      finalizarMision(d.resumen);
      break;
    }

    case "error": {
      canalLinea("SISTEMA", "FALLO: " + d.mensaje, "", "#e85555");
      chipMision("fallida");
      $("#mandoObj").textContent = d.mensaje;
      sonar("fallo");
      toast(d.mensaje.length > 70 ? d.mensaje.slice(0, 70) + "…" : d.mensaje);
      terminarTodo();
      break;
    }

    case "cerrado": {
      if (esActual) {
        esActual.close();
        esActual = null;
      }
      break;
    }
  }
}

function marcarPaso(n, est) {
  if (!estado.mision) return;
  const p = estado.mision.pasos.find((x) => x.n === n);
  if (p) p.estado = est;
  pintarPasos();
}

function finalizarMision(resumen) {
  const est = resumen.estado || "completada";
  estado.mision.estado = est;
  chipMision(est);
  clearInterval(timerMision);
  $("#mandoBar").style.width = "100%";
  $("#mandoCoste").textContent = fmtDinero(resumen.costo || 0);
  $("#mandoId").textContent = resumen.id || "—";

  terminarTodo();

  const ok = est === "completada";
  const parcial = est === "parcial";
  sonar(ok ? "exito" : parcial ? "entregado" : "fallo");
  window.dispatchEvent(new CustomEvent("aurora:fin", { detail: { estado: est, id: resumen.id || "" } }));

  $("#bannerIco").textContent = ok ? "✓" : parcial ? "!" : "✕";
  $("#bannerIco").style.color = ok ? "#5bc46a" : parcial ? "#e8a33d" : "#e85555";
  $("#bannerT").textContent = ok ? "MISIÓN COMPLETADA" : parcial ? "MISIÓN PARCIAL" : "MISIÓN FALLIDA";
  $("#bannerS").textContent =
    `${resumen.id || ""} · ${(resumen.participantes || []).map(nombreDe).join(" · ")} · ` +
    `${((resumen.duracion_ms || 0) / 1000).toFixed(1)}s · ${fmtCosto(resumen.costo || 0)}`;
  $("#banner").classList.add("on");
  $("#banner").dataset.mision = resumen.id || "";

  // celebración en el mapa
  const a = motor.entidades.find((e) => e.id === "almirante");
  if (a) motor.destello(motor.proyectar(a.gx, a.gy, 30).x, motor.proyectar(a.gx, a.gy, 30).y, ok ? "#5bc46a" : "#e8a33d", 30);

  cargarFlota().catch(() => {});
  cargarGasto();
  cargarResumen();
}

function terminarTodo() {
  limpiarVida();
  limpiarEntregaMision();
  estado.activos.clear();
  for (const e of motor.entidades) e.activo = false;
  renderRoster();
  actualizarHud();
  $("#cbEnviar")?.removeAttribute("disabled");
  $("#sbText").textContent = "En línea.";
  for (const [id, p] of Object.entries(PUESTOS)) {
    setTimeout(() => motor.moverA(id, p.x, p.y), 600 + Math.random() * 1200);
  }
  if (esActual) {
    esActual.close();
    esActual = null;
  }
}

// ---------- canal ----------
function canalLinea(who, texto, clase = "", color = null) {
  const log = $("#cLog");
  const d = document.createElement("div");
  d.className = "cl";
  d.innerHTML = `<span class="cl-who" style="color:${color || "#68798f"}">${esc(who)}</span>
    <span class="cl-txt ${clase}">${esc(texto)}</span>`;
  log.appendChild(d);
  log.scrollTop = log.scrollHeight;
}

function canalBloque(titulo, texto, tipo = "plan", meta = null) {
  const log = $("#cLog");
  const d = document.createElement("div");
  d.className = tipo === "plan" ? "cl-plan" : "cl-informe";
  d.innerHTML =
    `<span style="color:${tipo === "plan" ? "#e8b923" : "#5bc46a"};font-size:7px;letter-spacing:.12em">${esc(titulo)}</span>\n` +
    esc(texto) +
    (meta ? `<span class="cl-meta">${esc(meta)}</span>` : "");
  log.appendChild(d);
  log.scrollTop = log.scrollHeight;
}

function canalMeta(txt) {
  const log = $("#cLog");
  const m = document.createElement("div");
  m.className = "cl-meta";
  m.style.margin = "-2px 0 3px 80px";
  m.textContent = txt;
  log.appendChild(m);
  log.scrollTop = log.scrollHeight;
}

function canalTraspaso(de, a, resumen) {
  const log = $("#cLog");
  const d = document.createElement("div");
  d.className = "cl";
  d.innerHTML = `<span class="cl-who" style="color:${COLORES[de] || "#68798f"}">${esc(nombreDe(de))}</span>
    <span class="cl-flecha">➜</span>
    <span class="cl-who" style="color:${COLORES[a] || "#68798f"}">${esc(nombreDe(a))}</span>
    <span class="cl-txt orden">${esc(resumen || "te paso mi entrega")}</span>`;
  log.appendChild(d);
  log.scrollTop = log.scrollHeight;
}

function metaTexto(m) {
  if (!m) return "";
  return `${m.modelo || ""} · ${m.tokens || 0} tok · ${((m.ms || 0) / 1000).toFixed(1)}s · ${fmtCosto(m.costo || 0)}`;
}

function primeraLineaUtil(txt) {
  const lineas = String(txt)
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s#*\-•\d.)]+/, "").trim())
    .filter((l) => l.length > 12 && !/^(objetivo|asignación|orden|estado final)\s*:?$/i.test(l));
  const l = lineas[0] || String(txt).slice(0, 90);
  return l.length > 120 ? l.slice(0, 120) + "…" : l;
}

// ---------- canal general con todo el equipo ----------
function renderEquipo() {
  const log = $("#eLog");
  if (!log) return;
  log.innerHTML = "";
  const hist = chats.equipo || [];
  if (!hist.length) {
    const d = document.createElement("div");
    d.className = "msg sys";
    d.textContent = "Habla con toda la tripulación. El Almirante responde por todos.";
    log.appendChild(d);
  } else {
    for (const m of hist) log.appendChild(burbuja(m.role, m.text, m.meta));
  }
  log.scrollTop = log.scrollHeight;
}

function agregarEquipo(role, texto, meta = null) {
  if (!chats.equipo) chats.equipo = [];
  chats.equipo.push({ role, text: texto, meta });
  if (chats.equipo.length > 60) chats.equipo = chats.equipo.slice(-60);
  renderEquipo();
}

async function enviarEquipo() {
  const campo = $("#equipoTexto");
  const texto = campo.value.trim();
  if (!texto) return;
  campo.value = "";
  agregarEquipo("user", texto);

  estado.activos.add("almirante");
  motor.activar("almirante", true);
  motor.decir("almirante", "Escucho a la tripulación.", 4000);
  renderRoster();
  actualizarHud();

  const tmp = burbuja("assistant", "procesando");
  tmp.classList.add("typing");
  $("#eLog").appendChild(tmp);
  $("#eLog").scrollTop = $("#eLog").scrollHeight;
  $("#sbText").textContent = "El Almirante consulta al equipo...";

  try {
    const d = await api("/api/equipo", {
      method: "POST",
      body: JSON.stringify({ mensaje: texto }),
    });
    tmp.remove();
    agregarEquipo("assistant", d.respuesta, metaTexto(d.meta));
    agregarChat("almirante", "assistant", d.respuesta, metaTexto(d.meta));
    motor.decir("almirante", primeraLineaUtil(d.respuesta), 9000);
    $("#sbText").textContent = "En línea.";
    sonar("entregado");
    await cargarGasto();
  } catch (e) {
    tmp.remove();
    agregarEquipo("assistant", "FALLO: " + e.message);
    $("#sbText").textContent = "Fallo en el canal general.";
    sonar("fallo");
    toast("Error: " + e.message);
  } finally {
    estado.activos.delete("almirante");
    motor.activar("almirante", false);
    renderRoster();
    actualizarHud();
    campo.focus();
  }
}

// ---------- tareas repetitivas y programadas ----------
let tareasCache = [];
let tareaEditando = null;
let tarTimer = null;

function fechaBonita(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "—";
  return d.toLocaleString("es-CO", {
    year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

function modoLabel(modo) {
  return ({
    minutos: "CADA X MIN", horas: "CADA X HORAS", diaria: "DIARIA",
    semanal: "SEMANAL", cron: "CRON", una_vez: "UNA VEZ",
  })[modo] || String(modo || "").toUpperCase();
}

function reglaTarea(t) {
  if (t.modo === "minutos") return `cada ${t.cada} min`;
  if (t.modo === "horas") return `cada ${t.cada} h`;
  if (t.modo === "diaria") return `a las ${t.hora}`;
  if (t.modo === "semanal") {
    const nombres = ["D", "L", "M", "X", "J", "V", "S"];
    const ds = (t.dias || []).map((n) => nombres[n]).filter(Boolean).join(" ");
    return `${ds || "—"} · ${t.hora}`;
  }
  if (t.modo === "cron") return t.cron;
  if (t.modo === "una_vez") return fechaBonita(t.fecha);
  return t.modo;
}

function mostrarCamposTarea() {
  const modo = $("#tarModo")?.value || "minutos";
  const tipo = $("#tarTipo")?.value || "mision";
  const ver = (id, on) => $(id)?.classList.toggle("off", !on);
  ver("#tarCadaWrap", modo === "minutos" || modo === "horas");
  ver("#tarHoraWrap", modo === "diaria" || modo === "semanal");
  ver("#tarDiasWrap", modo === "semanal");
  ver("#tarCronWrap", modo === "cron");
  ver("#tarFechaWrap", modo === "una_vez");
  ver("#tarAgenteWrap", tipo === "agente");
  if (modo === "minutos") $("#tarCada").placeholder = "30";
  if (modo === "horas") $("#tarCada").placeholder = "2";
  if (modo === "semanal" && !$("#tarDias button.on")) {
    [1, 2, 3, 4, 5].forEach((d) => $(`#tarDias button[data-d="${d}"]`)?.classList.add("on"));
  }
}

function diasSeleccionados() {
  return $$("#tarDias button.on").map((b) => Number(b.dataset.d)).sort((a, b) => a - b);
}

function limpiarFormTarea() {
  tareaEditando = null;
  $("#tarNombre").value = "";
  $("#tarTexto").value = "";
  $("#tarTipo").value = "mision";
  $("#tarModo").value = "minutos";
  $("#tarCada").value = "30";
  $("#tarHora").value = "09:00";
  $("#tarCron").value = "0 9 * * 1-5";
  const d = new Date(Date.now() + 3600000 - new Date().getTimezoneOffset() * 60000);
  $("#tarFecha").value = d.toISOString().slice(0, 16);
  $("#tarActiva").checked = true;
  $$("#tarDias button").forEach((b) => b.classList.remove("on"));
  [1, 2, 3, 4, 5].forEach((n) => $(`#tarDias button[data-d="${n}"]`)?.classList.add("on"));
  $("#bTarGuardar").textContent = "GUARDAR TAREA";
  mostrarCamposTarea();
}

function cargarFormTarea(t) {
  tareaEditando = t.id;
  $("#tarNombre").value = t.nombre || "";
  $("#tarTexto").value = t.texto || "";
  $("#tarTipo").value = t.tipo || "mision";
  $("#tarModo").value = t.modo || "minutos";
  $("#tarCada").value = t.cada || 30;
  $("#tarHora").value = t.hora || "09:00";
  $("#tarCron").value = t.cron || "0 9 * * 1-5";
  if (t.fecha) {
    const d = new Date(t.fecha);
    if (Number.isFinite(d.getTime())) {
      $("#tarFecha").value = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }
  }
  if (t.agente && $(`#tarAgente option[value="${esc(t.agente)}"]`)) $("#tarAgente").value = t.agente;
  $("#tarActiva").checked = !!t.activa;
  $$("#tarDias button").forEach((b) => b.classList.toggle("on", (t.dias || []).includes(Number(b.dataset.d))));
  $("#bTarGuardar").textContent = "ACTUALIZAR TAREA";
  mostrarCamposTarea();
  $("#tarNombre").scrollIntoView?.({ block: "center", behavior: "smooth" });
}

function renderTareas() {
  const caja = $("#tarLista");
  if (!caja) return;
  const activas = tareasCache.filter((t) => t.activa && (t.modo !== "una_vez" || t.proxima)).length;
  $("#tarResumen").textContent = `${tareasCache.length} TAREA${tareasCache.length === 1 ? "" : "S"} · ${activas} ACTIVA${activas === 1 ? "" : "S"}`;

  if (!tareasCache.length) {
    caja.innerHTML = '<div class="cl-sys">Sin tareas. Crea la primera con el formulario de arriba.</div>';
    return;
  }

  const nombres = Object.fromEntries(estado.agentes.map((a) => [a.id, a.nombre]));
  const estadoTxt = {
    completada: "OK", parcial: "PARCIAL", fallida: "FALLO", pendiente: "PENDIENTE",
  };

  caja.innerHTML = tareasCache.map((t) => {
    const completadaUnaVez = t.modo === "una_vez" && !t.proxima;
    const on = !!t.activa && !completadaUnaVez;
    const chip = completadaUnaVez
      ? '<span class="tar-chip">COMPLETADA</span>'
      : `<span class="tar-chip ${on ? "on" : "off"}">${on ? "ACTIVA" : "PAUSADA"}</span>`;
    const ult = t.ultimoEstado && t.ultimoEstado !== "pendiente"
      ? `<span class="tar-chip ${t.ultimoEstado === "fallida" ? "off" : "warn"}">${esc(estadoTxt[t.ultimoEstado] || t.ultimoEstado)}</span>`
      : "";
    const hist = (t.historial || []).slice(-3).reverse().map((h) =>
      `<div>${esc(fechaBonita(h.t))} · ${esc(estadoTxt[h.estado] || h.estado)} · ${esc(h.detalle || "—")}</div>`
    ).join("");
    return `<div class="tar-item" data-id="${esc(t.id)}">
      <div class="tar-item-head">
        <span class="tar-nombre">${esc(t.nombre)}</span>
        <span class="tar-chip">${esc(modoLabel(t.modo))}</span>
        ${chip}${ult}
      </div>
      <div class="tar-meta">
        ${esc(reglaTarea(t))} · <b>próxima:</b> ${esc(completadaUnaVez ? "—" : fechaBonita(t.proxima))}
        · ejecuciones: ${t.ejecuciones || 0}${t.fallos ? ` · fallos: ${t.fallos}` : ""}
        · ${t.tipo === "agente" ? `agente: ${esc(nombres[t.agente] || t.agente)}` : "misión completa"}
      </div>
      <div class="tar-texto-item">${esc(t.texto)}</div>
      ${hist ? `<div class="tar-hist">${hist}</div>` : ""}
      <div class="tar-btns">
        <button class="mini" data-act="editar">EDITAR</button>
        <button class="mini" data-act="pausa">${on ? "PAUSAR" : "ACTIVAR"}</button>
        <button class="mini" data-act="ejecutar">EJECUTAR AHORA</button>
        <button class="mini" data-act="eliminar">ELIMINAR</button>
      </div>
    </div>`;
  }).join("");
}

async function cargarTareas(silencioso = false) {
  try {
    const d = await api("/api/tareas");
    tareasCache = d.tareas || [];
    renderTareas();
  } catch (e) {
    if (!silencioso && $("#tarLista")) {
      $("#tarLista").innerHTML = `<div class="cx-error">No pude leer las tareas: ${esc(e.message)}</div>`;
    }
  }
}

async function abrirTareas() {
  const sel = $("#tarAgente");
  if (sel && !sel.options.length) {
    sel.innerHTML = estado.agentes.map((a) =>
      `<option value="${esc(a.id)}">${esc(a.nombre)}</option>`
    ).join("") || '<option value="ingeniero">INGENIERO</option>';
  }
  if (!tareaEditando) limpiarFormTarea();
  $("#modalTareas").classList.add("on");
  await cargarTareas();
  if (!tarTimer) {
    tarTimer = setInterval(() => {
      if ($("#modalTareas").classList.contains("on")) cargarTareas(true);
    }, 15000);
  }
  sonar("abrir");
}

async function guardarTarea() {
  const texto = $("#tarTexto").value.trim();
  if (!texto) {
    toast("Escribe la instrucción de la tarea.");
    $("#tarTexto").focus();
    return;
  }
  const modo = $("#tarModo").value;
  const body = {
    nombre: $("#tarNombre").value.trim() || texto.slice(0, 60),
    texto,
    tipo: $("#tarTipo").value,
    agente: $("#tarAgente").value || "ingeniero",
    modo,
    cada: Number($("#tarCada").value) || 30,
    hora: $("#tarHora").value || "09:00",
    dias: diasSeleccionados(),
    cron: $("#tarCron").value.trim() || "0 9 * * 1-5",
    fecha: $("#tarFecha").value ? new Date($("#tarFecha").value).toISOString() : undefined,
    activa: $("#tarActiva").checked,
  };
  if (tareaEditando) body.id = tareaEditando;
  try {
    await api("/api/tareas", { method: "POST", body: JSON.stringify(body) });
    toast(tareaEditando ? "Tarea actualizada" : "Tarea programada");
    sonar("exito");
    limpiarFormTarea();
    await cargarTareas(true);
  } catch (e) {
    toast("Error: " + e.message);
    sonar("fallo");
  }
}

async function accionTarea(id, accion) {
  const t = tareasCache.find((x) => x.id === id);
  if (!t) return;
  if (accion === "editar") return cargarFormTarea(t);
  if (accion === "pausa") {
    try {
      await api("/api/tareas/estado", {
        method: "POST", body: JSON.stringify({ id, activa: !t.activa }),
      });
      toast(t.activa ? "Tarea pausada" : "Tarea reactivada");
      await cargarTareas(true);
    } catch (e) { toast("Error: " + e.message); }
    return;
  }
  if (accion === "eliminar") {
    if (!confirm(`¿Eliminar la tarea "${t.nombre}"?`)) return;
    try {
      await api("/api/tareas/eliminar", { method: "POST", body: JSON.stringify({ id }) });
      if (tareaEditando === id) limpiarFormTarea();
      toast("Tarea eliminada");
      await cargarTareas(true);
    } catch (e) { toast("Error: " + e.message); }
    return;
  }
  if (accion === "ejecutar") {
    if (!confirm(`¿Ejecutar ahora "${t.nombre}"? Consumirá tu API configurada.`)) return;
    toast("Ejecutando tarea…");
    try {
      const r = await api("/api/tareas/ejecutar", { method: "POST", body: JSON.stringify({ id }) });
      toast(r.estado ? `Tarea ${r.estado}` : "Tarea ejecutada");
      sonar(r.ok ? "exito" : "fallo");
      await cargarTareas(true);
    } catch (e) { toast("Error: " + e.message); sonar("fallo"); }
  }
}

function conectarTareas() {
  $("#tarModo")?.addEventListener("change", mostrarCamposTarea);
  $("#tarTipo")?.addEventListener("change", mostrarCamposTarea);
  $$("#tarDias button").forEach((b) => {
    b.onclick = () => {
      b.classList.toggle("on");
      sonar("click");
    };
  });
  $("#bTarGuardar")?.addEventListener("click", guardarTarea);
  $("#bTarLimpiar")?.addEventListener("click", () => { limpiarFormTarea(); sonar("cerrar"); });
  $("#bTarRecargar")?.addEventListener("click", () => cargarTareas());
  $("#tarLista")?.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const id = b.closest(".tar-item")?.dataset.id;
    if (id) accionTarea(id, b.dataset.act);
  });
}

// ---------- ajustes persistentes ----------
const NIVEL_PC = {
  off: "PC: OFF",
  workspace: "PC: ESPACIO DE TRABAJO",
  proyecto: "PC: PROYECTO",
  pc: "PC: ACCESO TOTAL",
};

function pintarPermisoPc() {
  const b = $("#cbPc");
  if (!b) return;
  const nivel = ajustes.codigo || "off";
  b.dataset.nivel = nivel;
  b.textContent = NIVEL_PC[nivel] || NIVEL_PC.off;
  b.title = nivel === "off"
    ? "Los agentes NO pueden tocar archivos. Pulsa para activarlo."
    : "Los agentes pueden crear y editar archivos. Pulsa para cambiarlo.";
}

function aplicarAjustes() {
  if (!motor) return;
  motor.noche = !!ajustes.noche;
  motor.velocidad = Number(ajustes.velocidad) || 1;
  motor.setLluvia(!!ajustes.lluvia);
  $("#bNoche")?.classList.toggle("on", motor.noche);
  $("#bLluvia")?.classList.toggle("on", !!ajustes.lluvia);
  $("#bSonido")?.classList.toggle("on", !!ajustes.sonido);
  audioOn(!!ajustes.sonido);
  pintarPermisoPc();
  if (ajustes.vidaAutonoma) programarVida();
  else if (!esActual && estado.activos.size === 0) limpiarVida();
}

async function cargarAjustes() {
  try {
    const d = await api("/api/ajustes");
    ajustes = { ...ajustes, ...d.ajustes };
  } catch {}
  aplicarAjustes();
}

function abrirAjustes() {
  $("#ajSonido").value = String(!!ajustes.sonido);
  $("#ajNoche").value = String(!!ajustes.noche);
  $("#ajVida").value = String(!!ajustes.vidaAutonoma);
  $("#ajVelocidad").value = String(ajustes.velocidad || 1);
  $("#ajPermisos").value = ajustes.permisos || "lectura";
  $("#ajCodigo").value = ajustes.codigo || "off";
  $("#ajCapturas").value = String(!!ajustes.capturas);
  $("#ajGraficos").value = String(!!ajustes.informeGraficos);
  $("#modalAjustes").classList.add("on");
  cargarAuditoria();
  sonar("abrir");
}

async function cargarAuditoria() {
  const el = $("#ajAuditoria");
  try {
    const d = await api("/api/auditoria");
    el.textContent = d.lineas.length ? d.lineas.join("\n") : "Sin acciones registradas.";
  } catch (e) {
    el.textContent = "No se pudo leer la auditoría: " + e.message;
  }
}

async function guardarAjustes() {
  const permisos = $("#ajPermisos").value;
  if (permisos === "operativo" && ajustes.permisos !== "operativo") {
    if (!confirm("El Hacker podrá pedir comandos de diagnóstico real y capturas. Solo lectura, nada destructivo. ¿Continuar?")) return;
  }
  const codigo = $("#ajCodigo").value;
  const avisosCodigo = {
    workspace: "Los agentes podrán crear y modificar archivos SOLO dentro de espacio-trabajo/. Cada escritura hace backup y queda auditada. ¿Continuar?",
    proyecto: "Los agentes podrán crear y modificar archivos del proyecto local, excepto secretos, datos y dependencias. Cada escritura hace backup y queda auditada. ¿Continuar?",
    pc: "Modo PC: además del espacio de trabajo y el proyecto, los agentes usarán las rutas extra declaradas en FLOTA_RUTAS_PERMITIDAS. Cada escritura hace backup y queda auditada. ¿Continuar?",
  };
  if (codigo !== "off" && ajustes.codigo !== codigo) {
    if (!confirm(avisosCodigo[codigo] || "¿Activar el permiso de código?")) return;
  }
  const patch = {
    sonido: $("#ajSonido").value === "true",
    noche: $("#ajNoche").value === "true",
    vidaAutonoma: $("#ajVida").value === "true",
    velocidad: Number($("#ajVelocidad").value) || 1,
    permisos,
    codigo,
    capturas: $("#ajCapturas").value === "true",
    informeGraficos: $("#ajGraficos").value === "true",
  };
  try {
    const d = await api("/api/ajustes", { method: "POST", body: JSON.stringify(patch) });
    ajustes = { ...ajustes, ...d.ajustes };
    aplicarAjustes();
    toast("Ajustes guardados");
    sonar("exito");
    $("#modalAjustes").classList.remove("on");
  } catch (e) {
    toast("Error: " + e.message);
    sonar("fallo");
  }
}

function restaurarAjustes() {
  if (!confirm("¿Volver a los valores base?")) return;
  $("#ajSonido").value = "true";
  $("#ajNoche").value = "false";
  $("#ajVida").value = "true";
  $("#ajVelocidad").value = "1";
  $("#ajPermisos").value = "lectura";
  $("#ajCodigo").value = "off";
  $("#ajCapturas").value = "true";
  $("#ajGraficos").value = "true";
  guardarAjustes();
}

// ---------- vida autónoma cuando no hay misión ----------
function enVida() {
  return !!(
    motor &&
    ajustes.vidaAutonoma &&
    !esActual &&
    estado.activos.size === 0 &&
    (!estado.mision || ["completada", "parcial", "fallida", "espera"].includes(estado.mision.estado))
  );
}

function limpiarVida() {
  for (const t of vidaTimers) clearTimeout(t);
  vidaTimers = [];
  if (!motor) return;
  for (const e of motor.entidades) {
    e.vida = "";
    e.vidaOcupada = false;
    e.alLlegar = null;
  }
}

function tVida(fn, ms) {
  const t = setTimeout(fn, ms / Math.max(0.5, Number(ajustes.velocidad) || 1));
  vidaTimers.push(t);
  return t;
}

function elegir(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function relacionDe(id, otro) {
  const a = estado.agentes.find((x) => x.id === id);
  return String((a?.relaciones || {})[otro]?.tipo || "neutro").toLowerCase();
}

function fraseVida(tipo, otro) {
  const mapa = {
    aliado: [`${otro}, ¿todo tranquilo por tu zona?`, `${otro}, buen trabajo hoy.`],
    tenso: [`${otro}, no me estorbes.`, `${otro}, dime solo lo necesario.`],
    rival: [`${otro}, estoy al tanto.`, `${otro}, vigila tus pasos.`],
    neutro: [`${otro}, ¿cómo va la guardia?`, `${otro}, buen turno.`],
  };
  return elegir(mapa[tipo] || mapa.neutro);
}

function volverPuesto(id) {
  const e = motor.entidades.find((x) => x.id === id);
  if (!e) return;
  e.vida = "";
  e.vidaOcupada = false;
  const p = PUESTOS[id];
  if (p) motor.moverA(id, p.x, p.y);
}

function planComer(e) {
  e.vidaOcupada = true;
  motor.decir(e.id, voz(e.id, "comer"), 3200);
  const p = elegir(PUNTOS.comedor);
  motor.moverA(e.id, p.x, p.y, () => {
    e.vida = "comiendo";
    motor.decir(e.id, vozSuelta(e.id), 4600);
    tVida(() => volverPuesto(e.id), 5200);
  });
}

function planDormir(e) {
  e.vidaOcupada = true;
  motor.decir(e.id, voz(e.id, "dormir"), 3200);
  const cama = PUESTOS[e.id]?.cama || { x: 21, y: 28 };
  motor.moverA(e.id, cama.x, cama.y, () => {
    e.vida = "durmiendo";
    tVida(() => volverPuesto(e.id), 9000 + Math.random() * 5000);
  });
}

function planPatrullar(e) {
  e.vidaOcupada = true;
  const destinos = [...PUNTOS.cubierta, ...PUNTOS.proa, ...PUNTOS.popa];
  const p = elegir(destinos);
  motor.decir(e.id, voz(e.id, "patrulla"), 3000);
  motor.moverA(e.id, p.x, p.y, () => {
    motor.decir(e.id, voz(e.id, "patrullaFin"), 3800);
    tVida(() => volverPuesto(e.id), 3200);
  });
}

function planCharlar(e) {
  const otros = motor.entidades.filter((o) => o.id !== e.id && !o.vidaOcupada && !o.activo);
  if (!otros.length) return planPatrullar(e);
  const o = elegir(otros);
  e.vidaOcupada = true;
  o.vidaOcupada = true;
  const i = Math.floor(Math.random() * ASIENTOS.length);
  const a = ASIENTOS[i], b = ASIENTOS[(i + 2) % ASIENTOS.length];
  motor.decir(e.id, `${o.nombre}. Dos palabras.`, 2800);
  motor.moverA(e.id, a.x, a.y, () => {
    motor.moverA(o.id, b.x, b.y, () => {
      const tipo = relacionDe(e.id, o.id);
      const [diceA, diceB] = vozCharla(e.id, o.id, tipo);
      motor.decir(e.id, diceA, 5600);
      tVida(() => motor.decir(o.id, diceB, 5200), 1100);
      motor.enlace(e.id, o.id, 4200);
      sonar("tecleo");
      tVida(() => {
        volverPuesto(e.id);
        volverPuesto(o.id);
      }, 6500);
    });
  });
}

function programarVida() {
  clearInterval(vidaInterval);
  vidaInterval = setInterval(() => {
    if (!motor || !enVida()) return;
    const libres = motor.entidades.filter(
      (e) => !e.vidaOcupada && !e.activo && (!e.ruta || e.destino >= e.ruta.length)
    );
    if (!libres.length) return;
    const e = elegir(libres);
    if (libres.length > 1 && Math.random() < 0.32) {
      planCharlar(e);
      return;
    }
    const r = Math.random();
    if (r < 0.32) planComer(e);
    else if (r < 0.56) planDormir(e);
    else planPatrullar(e);
  }, 2800 / Math.max(0.5, Number(ajustes.velocidad) || 1));
}

// ---------- informes claros, gráficos y fotos ----------
function parsearInforme(texto) {
  const secciones = [], graficos = [], fotos = [];
  let actual = null, dentroFence = false, bloque = [], estadoFinal = "";
  const titulos = /^(QU[ÉE] SE HIZO|PASO A PASO|QU[ÉE] SE ENCONTR[OÓ]|QU[ÉE] SIGNIFICA|QU[ÉE] SIGUE|OBJETIVO|PLAN|INFORME FINAL|INFORME|ASIGNACI[OÓ]N|DESARROLLO|CONCLUSI[OÓ]N)\b/i;

  for (const lineaRaw of String(texto || "").split(/\r?\n/)) {
    if (/^\s*(`{3,}|~{3,})\s*grafico\s*$/i.test(lineaRaw)) {
      if (!dentroFence) {
        dentroFence = true;
        bloque = [];
      } else {
        dentroFence = false;
        try {
          const g = JSON.parse(bloque.join("\n"));
          if (g && Array.isArray(g.datos)) graficos.push(g);
        } catch {}
      }
      continue;
    }
    if (dentroFence) {
      bloque.push(lineaRaw);
      continue;
    }

    for (const m of lineaRaw.matchAll(/\[FOTO:\s*([^\]]+)\]/gi)) {
      const p = m[1].trim();
      if (/^\/capturas\/[\w.-]+\.png$/i.test(p)) fotos.push(p);
    }

    const linea = lineaRaw
      .replace(/\[FOTO:\s*[^\]]+\]/gi, "")
      .replace(/^\s{0,3}#{1,6}\s*/, "")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/__(.+?)__/g, "$1")
      .replace(/^\s*([-*+])\s+/, "• ")
      .trim();
    if (!linea) continue;

    const ef = linea.match(/^ESTADO\s*FINAL\s*:\s*(.+)$/i);
    if (ef) {
      estadoFinal = ef[1].trim();
      continue;
    }

    const hm = linea.match(titulos);
    if (hm) {
      const resto = linea.slice(hm[0].length).replace(/^[\s:•\-]+/, "").trim();
      actual = { titulo: hm[1].toUpperCase(), lineas: resto ? [resto] : [] };
      secciones.push(actual);
      continue;
    }

    if (actual) actual.lineas.push(linea);
  }

  const vistosG = new Set();
  const graficosUnicos = graficos.filter((g) => {
    const k = JSON.stringify(g);
    if (vistosG.has(k)) return false;
    vistosG.add(k);
    return true;
  });

  if (!secciones.length) {
    const todas = String(texto || "").split(/\r?\n/)
      .map((l) => l.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^\s{0,3}#{1,6}\s*/, "").trim())
      .filter(Boolean);
    secciones.push({ titulo: "INFORME", lineas: todas });
  }

  return {
    secciones,
    graficos: graficosUnicos,
    fotos: [...new Set(fotos)],
    estadoFinal,
  };
}

function htmlGrafico(g) {
  const datos = (g.datos || []).filter((d) => d && typeof d === "object");
  if (!datos.length) return "";
  const tipo = String(g.tipo || "tabla").toLowerCase();
  const titulo = esc(g.titulo || "GRÁFICO");
  let cuerpo = "";

  if (tipo === "barras") {
    const max = Math.max(1, ...datos.map((d) => Math.abs(Number(d.valor) || 0)));
    cuerpo = datos.map((d) => {
      const v = Number(d.valor) || 0;
      const pct = Math.min(100, Math.round((Math.abs(v) / max) * 100));
      return `<div class="barra"><span>${esc(d.etiqueta || "—")}</span><span class="barra-track"><i style="width:${pct}%"></i></span><b>${esc(v)}</b></div>`;
    }).join("");
  } else if (tipo === "linea") {
    const vals = datos.map((d) => Number(d.valor) || 0);
    const max = Math.max(...vals, 1), min = Math.min(...vals, 0);
    const pts = vals.map((v, i) => {
      const x = 8 + (i * 284) / Math.max(1, vals.length - 1);
      const y = 62 - ((v - min) / (max - min || 1)) * 52;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
    cuerpo = `<div class="inf-linea"><svg viewBox="0 0 300 70" preserveAspectRatio="none">
      <line x1="8" y1="62" x2="292" y2="62" stroke="#22303f"/>
      <polyline points="${pts}" fill="none" stroke="#3fd0c9" stroke-width="2"/>
      ${datos.map((d, i) => `<circle cx="${(8 + (i * 284) / Math.max(1, vals.length - 1)).toFixed(1)}" cy="${(62 - ((vals[i] - min) / (max - min || 1)) * 52).toFixed(1)}" r="2.5" fill="#e8b923"/>`).join("")}
      </svg></div>`;
  } else if (tipo === "torta") {
    const colores = ["#3fd0c9", "#e8b923", "#c77dba", "#5bc46a", "#e08e5f", "#4fa3d1"];
    const total = datos.reduce((s, d) => s + Math.max(0, Number(d.valor) || 0), 0) || 1;
    let acc = 0;
    const partes = datos.map((d, i) => {
      const v = Math.max(0, Number(d.valor) || 0);
      const ini = (acc / total) * 360;
      acc += v;
      return `${colores[i % colores.length]} ${ini.toFixed(1)}deg ${((acc / total) * 360).toFixed(1)}deg`;
    });
    cuerpo = `<div class="inf-torta"><div class="torta-circulo" style="background:conic-gradient(${partes.join(",")})"></div>
      <div class="torta-key">${datos.map((d) => `<span>${esc(d.etiqueta || "—")}: ${esc(d.valor || 0)}</span>`).join("")}</div></div>`;
  } else {
    const cols = Object.keys(datos[0]).filter((k) => k !== "valor" && k !== "etiqueta");
    cuerpo = `<table class="inf-tabla"><tr><th>ETIQUETA</th><th>VALOR</th>${cols.map((c) => `<th>${esc(c.toUpperCase())}</th>`).join("")}</tr>
      ${datos.map((d) => `<tr><td>${esc(d.etiqueta || "—")}</td><td>${esc(d.valor ?? "—")}</td>${cols.map((c) => `<td>${esc(d[c])}</td>`).join("")}</tr>`).join("")}</table>`;
  }

  return `<div class="inf-grafico"><span class="graf-titulo">${titulo}</span>${cuerpo}</div>`;
}

function htmlInforme(texto) {
  const p = parsearInforme(texto);
  let h = "";
  for (const sec of p.secciones) {
    h += `<div class="inf-bloque"><b class="inf-titulo">${esc(sec.titulo)}</b>`;
    for (const l of sec.lineas) {
      if (/^\d+[.)]\s*/.test(l)) h += `<div class="inf-paso">${esc(l)}</div>`;
      else if (/^[-•]\s*/.test(l)) h += `<div class="inf-lista">${esc(l)}</div>`;
      else h += `<div>${esc(l)}</div>`;
    }
    h += "</div>";
  }
  if (p.graficos.length) {
    if (ajustes.informeGraficos) h += p.graficos.map(htmlGrafico).join("");
    else h += '<div class="inf-nota">Gráficos ocultos por ajustes.</div>';
  }
  for (const f of p.fotos) {
    h += `<img class="inf-foto" src="${esc(f)}" alt="Captura del sistema">`;
  }
  if (p.estadoFinal) h += `<div class="inf-nota">Estado declarado: ${esc(p.estadoFinal)}</div>`;
  return h || '<div class="inf-nota">Sin contenido.</div>';
}

function canalInforme(texto, meta = null) {
  const d = document.createElement("div");
  d.className = "cl-informe informe-runtime";
  d.innerHTML = `<span class="inf-head">INFORME FINAL · LENGUAJE CLARO</span>` +
    htmlInforme(texto) +
    (meta ? `<span class="cl-meta">${esc(meta)}</span>` : "");
  $("#cLog").appendChild(d);
  $("#cLog").scrollTop = $("#cLog").scrollHeight;
}

// ---------- historial ----------
const ESTADOS = {
  completada: ["COMPLETADA", "#5bc46a"],
  parcial: ["PARCIAL", "#e8a33d"],
  fallida: ["FALLIDA", "#e85555"],
  en_curso: ["EN CURSO", "#3fd0c9"],
  planificando: ["PLANIFICANDO", "#3fd0c9"],
  consolidando: ["CONSOLIDANDO", "#3fd0c9"],
  creada: ["CREADA", "#68798f"],
};

async function abrirHistorial() {
  $("#modalHistorial").classList.add("on");
  sonar("abrir");
  await cargarHistorial();
}

async function cargarHistorial() {
  const lista = $("#histLista");
  lista.innerHTML = '<div class="cl-sys">Cargando...</div>';
  try {
    const d = await api("/api/misiones?limite=60");
    const r = await api("/api/db/resumen");
    const rr = r.resumen;
    $("#hResumen").textContent =
      `${rr.total} misiones · ${rr.completadas} ok · ${rr.parciales} parciales · ${rr.fallidas} fallidas · ${rr.tasa_exito}% éxito`;
    lista.innerHTML = "";
    if (!d.misiones.length) {
      lista.innerHTML = '<div class="cl-sys">Sin misiones registradas.</div>';
      return;
    }
    for (const m of d.misiones) {
      const [txt, col] = ESTADOS[m.estado] || ["—", "#68798f"];
      const item = document.createElement("div");
      item.className = "hist-item";
      item.dataset.id = m.id;
      const fecha = new Date(m.creada).toLocaleString("es-CO", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      item.innerHTML = `
        <div class="hi-top">
          <span class="hi-id">${esc(m.id)}</span>
          ${m.origen ? `<span class="hi-origen">↳ ${esc(m.origen)}</span>` : ""}
          <span style="color:${col}">${txt}</span>
          <span style="margin-left:auto">${fecha}</span>
        </div>
        <div class="hi-txt">${esc(m.mision)}</div>
        <div class="hi-top">
          <span>${m.pasos_ok}/${m.pasos} pasos</span>
          <span>${((m.duracion_ms || 0) / 1000).toFixed(1)}s</span>
          <span style="margin-left:auto">${(m.participantes || []).map(nombreDe).join(" · ")}</span>
        </div>`;
      item.onclick = () => {
        $$(".hist-item").forEach((x) => x.classList.remove("sel"));
        item.classList.add("sel");
        sonar("click");
        verMision(m.id);
      };
      lista.appendChild(item);
    }
  } catch (e) {
    lista.innerHTML = `<div class="cl-sys">Error: ${esc(e.message)}</div>`;
  }
}

async function verMision(id) {
  estado.misionSeleccionada = id;
  const det = $("#histDetalle");
  det.innerHTML = '<div class="cl-sys">Cargando...</div>';
  try {
    const d = await api("/api/mision?id=" + encodeURIComponent(id));
    const m = d.mision;
    const [txt, col] = ESTADOS[m.estado] || ["—", "#68798f"];
    const fecha = new Date(m.creada).toLocaleString("es-CO");
    det.innerHTML = `
      <div class="hd-titulo" style="color:${col}">${esc(m.id)} · ${txt}</div>
      ${m.origen ? `<div class="hd-origen">↳ Continuación de ${esc(m.origen)}</div>` : ""}
      <div style="font-size:9px;color:#cfdcec;line-height:1.5">${esc(m.mision)}</div>
      <div style="font-size:7.5px;color:#6d8098;margin-top:5px">
        ${fecha} · ${((m.duracion_ms || 0) / 1000).toFixed(1)}s · ${fmtCosto(m.costo || 0)} · ${m.tokens} tokens
      </div>
      ${m.objetivo ? `<div class="hd-bloque plan"><b style="color:#e8b923;font-size:7px">OBJETIVO</b>\n${esc(m.objetivo)}</div>` : ""}
      ${m.plan ? `<div class="hd-bloque plan"><b style="color:#e8b923;font-size:7px">PLAN</b>\n${esc(m.plan)}</div>` : ""}
      <table class="hd-tabla">
        <tr><th>#</th><th>AGENTE</th><th>ESTADO</th><th>TAREA</th></tr>
        ${m.pasos.map((p) => `<tr>
          <td>${p.n}</td>
          <td style="color:${COLORES[p.agente] || "#cfdcec"}">${esc(p.nombre)}</td>
          <td style="color:${p.estado === "entregado" ? "#5bc46a" : p.estado === "fallido" ? "#e85555" : "#6d8098"}">${p.estado}</td>
          <td>${esc((p.tarea || "").slice(0, 90))}</td>
        </tr>`).join("")}
      </table>
      ${m.informe ? `<div class="hd-bloque info"><b style="color:#5bc46a;font-size:7px">INFORME CLARO</b>${htmlInforme(m.informe)}</div>` : ""}
      ${m.error ? `<div class="hd-bloque" style="border-color:#e85555;color:#e85555">ERROR: ${esc(m.error)}</div>` : ""}
    `;
  } catch (e) {
    det.innerHTML = `<div class="cl-sys">Error: ${esc(e.message)}</div>`;
  }
}

// ---------- reloj ----------
function reloj() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  $("#hRel").textContent = `${hh}:${mm}`;
  $("#sbClock").textContent = `${d.toLocaleDateString("es-CO")} ${hh}:${mm}:${ss}`;
}

// ---------- inicio ----------
async function iniciar() {
  motor = new Base($("#mapa"));
  window.__motor = motor;

  // el lienzo cambia de tamaño cuando la interfaz termina de montarse:
  // si no se recalcula, el móvil arranca con un zoom que corta el buque
  const reencuadrar = () => {
    if (!motor) return;
    motor.redimensionar();
    motor.encajar(true);
  };
  setTimeout(reencuadrar, 60);
  setTimeout(reencuadrar, 400);
  window.addEventListener("orientationchange", () => setTimeout(reencuadrar, 260));
  window.addEventListener("resize", () => setTimeout(reencuadrar, 120));

  await cargarAjustes();
  cargarTareas(true).catch(() => {});

  try {
    await cargarFlota();
  } catch (e) {
    if (/token/i.test(e.message) && !TOKEN) {
      TOKEN = (prompt("Token de acceso de la base:") || "").trim();
      if (TOKEN) localStorage.setItem("aurora_token", TOKEN);
      try {
        await cargarFlota();
      } catch (e2) {
        $("#sbText").textContent = "Sin conexión: " + e2.message;
      }
    } else {
      $("#sbText").textContent = "Sin conexión: " + e.message;
    }
  }

  aplicarPerfilTema();
  aplicarPerfilAFlota();
  renderRoster();

  if (!estado.agentes.length) {
    estado.agentes = Object.keys(PUESTOS).map((id) => ({
      id,
      nombre: AVATARES[id]?.nombre || id,
      rango: AVATARES[id]?.rango || "—",
      rol: "—",
      modelo: "—",
      misiones: 0,
      turnosMemoria: 0,
      ultimaAccion: "Sin actividad",
    }));
    renderRoster();
  }

  // entidades
  for (const a of estado.agentes) {
    const p = PUESTOS[a.id] || { x: 12.5, y: 19, sala: "reunion" };
    motor.agregarEntidad({
      id: a.id,
      nombre: a.nombre,
      color: COLORES[a.id] || "#3fd0c9",
      gx: p.x,
      gy: p.y,
      sala: p.sala,
      ruta: [],
      destino: 0,
      velocidad: 2.3 + Math.random() * 0.4,
      activo: false,
      sel: false,
      frame: 0,
      dir: "down",
      fase: Math.random() * 6.28,
      caminando: false,
      pausa: 0,
    });
  }

  await cargarGasto();
  await cargarResumen();
  seleccionar("almirante");
  $("#side").classList.remove("on");
  motor.setPanel(false);

  let ultimo = performance.now();
  function loop(t) {
    const dt = Math.min(t - ultimo, 60);
    ultimo = t;
    motor.render(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  programarVida();
  programarEventos();

  // ---------- interacción con el mapa ----------
  const cv = $("#mapa");
  const punteros = new Map();
  let ax = 0, ay = 0, movido = false, distPellizco = 0, centroAnterior = null;

  const where = (ev) => {
    const r = cv.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  };
  const centroPunteros = () => {
    const p = [...punteros.values()];
    return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
  };
  const distPunteros = () => {
    const p = [...punteros.values()];
    return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
  };

  cv.addEventListener("pointerdown", (ev) => {
    ev.preventDefault();
    const p = where(ev);
    punteros.set(ev.pointerId, p);
    cv.setPointerCapture(ev.pointerId);
    if (punteros.size === 1) { movido = false; ax = p.x; ay = p.y; centroAnterior = null; }
    if (punteros.size === 2) { distPellizco = distPunteros(); centroAnterior = centroPunteros(); movido = true; }
    cv.style.cursor = "grabbing";
  });
  cv.addEventListener("pointermove", (ev) => {
    const p = where(ev);
    if (punteros.has(ev.pointerId)) punteros.set(ev.pointerId, p);

    if (punteros.size === 2) {
      const d = distPunteros();
      if (distPellizco > 0) {
        const c = centroPunteros();
        const factor = Math.max(0.88, Math.min(1.14, d / distPellizco));
        const anterior = centroAnterior;
        if (anterior) motor.pan((c.x - anterior.x) * 0.9, (c.y - anterior.y) * 0.9);
        motor.zoomEn(factor, c.x, c.y);
        centroAnterior = c;
      }
      distPellizco = d;
      return;
    }
    if (punteros.size === 1) {
      const dx = p.x - ax, dy = p.y - ay;
      if (Math.abs(dx) + Math.abs(dy) > 4) movido = true;
      if (movido) motor.pan(dx * 1.1, dy * 1.1);
      ax = p.x; ay = p.y;
      return;
    }
    const hit = motor.hitTest(p.x, p.y);
    if (hit !== motor.hover) { motor.hover = hit; if (hit) sonar("hover"); }
    const salaHover = hit ? null : motor.hitSala(p.x, p.y);
    mostrarTipSala(salaHover, ev.clientX, ev.clientY);
    cv.style.cursor = hit || salaHover ? "pointer" : "grab";
  });
  const soltar = (ev) => {
    const eraPellizco = punteros.size === 2;
    punteros.delete(ev.pointerId);
    distPellizco = 0;
    centroAnterior = null;
    if (punteros.size === 1) { const p = [...punteros.values()][0]; ax = p.x; ay = p.y; }
    cv.style.cursor = "grab";
    if (movido || eraPellizco || punteros.size) return;
    const p = where(ev);
    const hit = motor.hitTest(p.x, p.y);
    if (hit) return seleccionar(hit.id);
    const sala = motor.hitSala(p.x, p.y);
    if (sala) {
      const dueno = Object.entries(PUESTOS).find(([, q]) => q.sala === sala);
      if (dueno) return seleccionar(dueno[0]);
      toast(SALAS[sala].nombre);
      sonar("click");
    }
  };
  cv.addEventListener("pointerup", soltar);
  cv.addEventListener("pointercancel", soltar);
  cv.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    const p = where(ev);
    const delta = Math.max(-120, Math.min(120, ev.deltaY));
    motor.zoomEn(Math.exp(-delta * 0.002), p.x, p.y);
  }, { passive: false });
}

// ---------- coreografía de entrega de misión ----------
function prepararEntregaMision() {
  if (!motor) return;
  const pf = perfil();
  let yo = motor.entidades.find((e) => e.id === "__usuario__");
  if (!yo) {
    yo = motor.agregarEntidad({
      id: "__usuario__",
      nombre: (pf?.nombre || "COMANDANTE").toUpperCase(),
      color: pf?.avatar?.acento || "#e8b923",
      gx: 23.4, gy: 27.4, sala: "reunion", ruta: [], destino: 0,
      velocidad: 2.8, activo: false, sel: false, frame: 0, dir: "down", fase: 0,
      caminando: false, pausa: 0,
    });
    registrarAvatar("__usuario__", { nombre: yo.nombre, color: yo.color });
  }
  // el comandante entra a la sala y entrega el sobre al capitán
  motor.moverA("__usuario__", 25.0, 25.8, () => {
    motor.decir("almirante", "Misión recibida. Convoco al estado mayor.", 4200);
  });
  motor.entregarSobre("__usuario__", "almirante", 6200);
  motor.expresar("__usuario__", "serio", 5000);
  motor.expresar("almirante", "sorprendido", 2600);
  motor.enfocar(["__usuario__", "almirante"], 5200);
}

function limpiarEntregaMision() {
  if (!motor) return;
  motor.entrega = null;
  motor.salaAlarma = null;
  motor._enfocoHasta = 0;
  motor.entidades = motor.entidades.filter((e) => e.id !== "__usuario__");
}

// ---------- navegación a salas ----------
function irASala(id) {
  if (!id || !motor || !SALAS[id]) return;
  motor.centrarSala(id);
  $("#crumbSala").textContent = (SALAS[id].corto || id).toUpperCase();
  $$("#navSalas button").forEach((b) => b.classList.toggle("on", b.dataset.sala === id));
  sonar("seleccion");
}

// ---------- barra de tarea (estilo chat) ----------
const CB_PLANTILLAS = {
  resumen: "Prepara un resumen ejecutivo con 3 conclusiones claras, los datos que las respaldan y los próximos pasos.",
  investigar: "Investiga el tema con fuentes fiables. Separa hallazgos verificados, fuentes consultadas y dudas pendientes.",
  plan: "Elabora un plan de acción con objetivos medibles, responsables, plazos y riesgos. Prioriza las tareas críticas.",
  revisar: "Revisa el material adjunto. Detecta errores, riesgos y mejoras concretas, y propón una versión corregida.",
};
const CB_PRIOS = [
  { id: "normal", etiqueta: "NORMAL", prefijo: "" },
  { id: "alta", etiqueta: "ALTA", prefijo: "[PRIORIDAD ALTA] " },
  { id: "urgente", etiqueta: "URGENTE", prefijo: "[URGENTE] " },
];
let cbPrioridad = "normal";

function actualizarBarraHint() {
  const hint = $("#cbHint");
  if (!hint) return;
  const p = CB_PRIOS.find((x) => x.id === cbPrioridad) || CB_PRIOS[0];
  const n = (estado.adjuntos || []).length;
  const adj = n ? `${n} archivo${n > 1 ? "s" : ""} · ` : "";
  hint.textContent = `${adj}Prioridad ${p.etiqueta.toLowerCase()} · Enter envía, Mayús+Enter nueva línea · el Almirante reparte el trabajo.`;
  const btn = $("#cbPrioridad");
  if (btn) {
    btn.dataset.prio = cbPrioridad;
    btn.title = `Prioridad: ${p.etiqueta} · pulsa para cambiar`;
  }
  pintarPermisoPc();
}

function medirBarra() {
  const bar = $("#chatbar");
  if (!bar) return;
  const espacio = Math.round(bar.getBoundingClientRect().height) + 46;
  document.documentElement.style.setProperty("--cb-space", espacio + "px");
}

function ajustarAltoBarra() {
  const t = $("#cbTexto");
  if (!t) return;
  t.style.height = "auto";
  t.style.height = Math.min(120, t.scrollHeight) + "px";
  medirBarra();
}

function enviarDesdeBarra() {
  const t = $("#cbTexto");
  const texto = (t?.value || "").trim();
  if (!texto) {
    t?.focus();
    return;
  }
  if (estado.mision && !["completada", "parcial", "fallida", "espera"].includes(estado.mision.estado)) {
    toast("Hay una misión en curso. Espera a que termine.");
    return;
  }
  const prefijo = (CB_PRIOS.find((x) => x.id === cbPrioridad) || CB_PRIOS[0]).prefijo;
  const oculto = $("#misionTexto");
  if (oculto) oculto.value = prefijo + texto;
  t.value = "";
  ajustarAltoBarra();
  cbPrioridad = "normal";
  actualizarBarraHint();
  sonar("seleccion");
  despacharMision();
}

function conectarBarra() {
  const t = $("#cbTexto");
  if (!t) return;

  t.addEventListener("input", ajustarAltoBarra);
  t.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      enviarDesdeBarra();
    }
  });

  $("#cbAdjuntar").onclick = () => $("#misionArchivos").click();
  $("#cbPc").onclick = () => { abrirAjustes(); setTimeout(() => $("#ajCodigo")?.focus(), 200); };

  const cajaPlantillas = $("#cbPlantillas");
  $("#cbPlantilla").onclick = (e) => {
    e.stopPropagation();
    if (!cajaPlantillas) return;
    cajaPlantillas.hidden = !cajaPlantillas.hidden;
    sonar("abrir");
  };
  cajaPlantillas?.querySelectorAll("[data-plantilla]").forEach((b) => {
    b.onclick = () => {
      const texto = CB_PLANTILLAS[b.dataset.plantilla] || "";
      t.value = t.value.trim() ? `${t.value.trim()}\n${texto}` : texto;
      cajaPlantillas.hidden = true;
      ajustarAltoBarra();
      t.focus();
      sonar("seleccion");
    };
  });
  document.addEventListener("click", (e) => {
    if (cajaPlantillas && !cajaPlantillas.hidden && !cajaPlantillas.contains(e.target) && e.target.id !== "cbPlantilla") {
      cajaPlantillas.hidden = true;
    }
  });

  $("#cbPrioridad").onclick = () => {
    const i = CB_PRIOS.findIndex((x) => x.id === cbPrioridad);
    cbPrioridad = CB_PRIOS[(i + 1) % CB_PRIOS.length].id;
    actualizarBarraHint();
    sonar("click");
  };
  $("#cbProgramar").onclick = () => {
    if (t.value.trim()) $("#tarTexto").value = t.value.trim();
    $("#modalNueva").classList.remove("on");
    abrirTareas();
    sonar("abrir");
  };

  $("#cbAvanzado").onclick = () => {
    $("#modalNueva").classList.add("on");
    if (t.value.trim()) $("#misionTexto").value = t.value.trim();
    sonar("abrir");
  };

  // los adjuntos se pintan en la propia barra
  $("#misionArchivos").addEventListener("change", () => {
    setTimeout(() => {
      renderAdjuntos("adjuntos", "#cbAdj");
      actualizarBarraHint();
    }, 260);
  });

  ajustarAltoBarra();
  actualizarBarraHint();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(medirBarra).observe($("#chatbar"));
  }
  window.addEventListener("resize", medirBarra);
  medirBarra();
}

// ---------- abrir en el móvil ----------
let conexionActual = null;

async function abrirConexion() {
  const caja = $("#cxLista");
  caja.innerHTML = '<div class="cx-cargando">Leyendo la red…</div>';
  $("#modalConexion").classList.add("on");
  try {
    conexionActual = await api("/api/conexion");
  } catch (e) {
    caja.innerHTML = `<div class="cx-error">No pude leer la red: ${esc(e.message)}</div>`;
    return;
  }
  const d = conexionActual;
  const utiles = d.enlaces.filter((e) => e.tipo !== "hotspot");

  caja.innerHTML = utiles.map((e) => `
    <div class="cx-item">
      <div class="cx-txt">
        <span class="cx-et">${esc(e.etiqueta)}</span>
        <span class="cx-url">${esc(e.url)}</span>
      </div>
      <button class="mini" data-cx="${esc(e.url)}">copiar</button>
    </div>`).join("");

  caja.querySelectorAll("[data-cx]").forEach((b) => {
    b.onclick = async () => {
      const url = b.dataset.cx;
      try {
        await navigator.clipboard.writeText(url);
        b.textContent = "copiado";
        toast("Enlace copiado. Pégalo en el móvil.");
      } catch {
        // sin permiso de portapapeles: seleccionar el texto
        const r = document.createRange();
        r.selectNodeContents(b.parentElement.querySelector(".cx-url"));
        const sel = getSelection();
        sel.removeAllRanges(); sel.addRange(r);
        toast("Selecciona y copia el enlace");
      }
      setTimeout(() => (b.textContent = "copiar"), 1800);
    };
  });

  $("#cxNota").innerHTML = d.expuesto
    ? "Servidor abierto a la red local. Si estás en una red pública, cualquiera con el enlace puede entrar."
    : '<b style="color:var(--red)">El servidor solo escucha en 127.0.0.1.</b> Pon FLOTA_BIND=0.0.0.0 en .env y reinicia.';
  sonar("abrir");
}

async function copiarEnlaceMovil() {
  const d = conexionActual;
  if (!d) return;
  const e = d.enlaces.find((x) => x.tipo === "red") || d.enlaces[0];
  try {
    await navigator.clipboard.writeText(e.url);
    toast("Enlace copiado");
  } catch {
    toast("Copia el enlace de la lista");
  }
}

// ---------- proveedores de IA ----------
let provEstado = null;

async function abrirProveedores(silencioso) {
  try {
    provEstado = await api("/api/proveedores");
  } catch (e) {
    toast("No pude leer los proveedores: " + e.message);
    return;
  }
  pintarProveedores();
  $("#modalProv").classList.add("on");
  if (!silencioso) sonar("abrir");
}

function actualizarNotaProv() {
  const id = $("#provSel").value;
  const c = (provEstado?.catalogo || []).find((x) => x.id === id);
  $("#provNota").textContent = c ? c.nota || "" : "Cualquier API compatible con OpenAI: escribe la URL base y el modelo.";
  $("#provWeb").href = c?.web || "https://openrouter.ai/keys";
  $("#provWeb").style.display = c?.web ? "" : "none";
  const inputModelo = $("#provModelo");
  inputModelo.placeholder = c?.modelo ? `por defecto: ${c.modelo}` : "ej: mi-modelo";
  $("#provClave").placeholder = c?.sinClave ? "sin clave (local)" : "sk-...";
}

function pintarProveedores() {
  const d = provEstado;
  if (!d) return;
  $("#provResumen").textContent = d.configurado
    ? `${d.disponibles} de ${d.totalClaves} claves listas`
    : "SIN API CONFIGURADA";

  const sel = $("#provSel");
  if (!sel.options.length) {
    sel.innerHTML = d.catalogo.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join("") +
      '<option value="custom">Otro (compatible OpenAI)</option>';
    sel.onchange = actualizarNotaProv;
    actualizarNotaProv();
  }

  const caja = $("#provLista");
  if (!d.proveedores.length) {
    caja.innerHTML = `<div class="prov-vacio">Todavía no hay ninguna API conectada.<br>Añade una abajo: la flota no puede pensar sin ella.</div>`;
    return;
  }

  caja.innerHTML = d.proveedores.map((p, i) => {
    const claves = p.sinClave
      ? `<div class="prov-clave"><span class="pc-nom">local</span><span class="pc-estado ok">sin clave</span></div>`
      : p.claves.map((c, j) => `
        <div class="prov-clave">
          <span class="pc-nom" title="${esc(c.pista)}">${esc(c.etiqueta)} · ${esc(c.pista)}</span>
          <span class="pc-usos">${c.usos} usos</span>
          <span class="pc-estado ${c.estado.replace(/[^a-z]/g, "")}">${esc(c.estado)}${c.reinicio ? " · " + esc(c.reinicio) : ""}</span>
          <button class="mini" data-prov-probar="${esc(p.id)}" data-prov-idx="${j}">probar</button>
          <button class="mini" data-prov-quitar="${esc(p.id)}" data-prov-idx="${j}">quitar</button>
        </div>`).join("");

    return `
      <div class="prov-card ${p.activo ? "" : "off"}">
        <div class="prov-card-head">
          <b>${esc(p.nombre)}</b>
          <span class="prov-modelo-txt">${esc(p.modelo || "sin modelo")}</span>
          <span class="prov-orden">#${i + 1}</span>
          <button class="mini" data-prov-subir="${esc(p.id)}">↑</button>
          <button class="mini" data-prov-bajar="${esc(p.id)}">↓</button>
          <button class="mini" data-prov-toggle="${esc(p.id)}">${p.activo ? "pausar" : "activar"}</button>
          <button class="mini" data-prov-borrar="${esc(p.id)}">eliminar</button>
        </div>
        <div class="prov-claves">${claves}</div>
      </div>`;
  }).join("");

  caja.querySelectorAll("[data-prov-probar]").forEach((b) => {
    b.onclick = async () => {
      b.disabled = true; b.textContent = "…";
      try {
        const r = await api("/api/proveedores/probar", {
          method: "POST",
          body: JSON.stringify({ proveedor: b.dataset.provProbar, indice: Number(b.dataset.provIdx) }),
        });
        const res = r.resultado;
        b.textContent = res.ok ? `OK ${res.ms}ms` : "falló";
        toast(res.ok ? `Responde: ${res.muestra}` : res.error.slice(0, 110));
        if (res.ok) sonar("exito"); else sonar("fallo");
        setTimeout(() => abrirProveedores(true), 900);
      } catch (e) {
        b.textContent = "error"; toast(e.message);
      } finally { b.disabled = false; }
    };
  });
  caja.querySelectorAll("[data-prov-quitar]").forEach((b) => {
    b.onclick = async () => {
      provEstado = await api("/api/proveedores", {
        method: "POST",
        body: JSON.stringify({ accion: "quitar", proveedor: b.dataset.provQuitar, indice: Number(b.dataset.provIdx) }),
      });
      pintarProveedores();
    };
  });
  caja.querySelectorAll("[data-prov-borrar]").forEach((b) => {
    b.onclick = async () => {
      if (!confirm("¿Quitar este proveedor completo?")) return;
      provEstado = await api("/api/proveedores", {
        method: "POST",
        body: JSON.stringify({ accion: "quitar", proveedor: b.dataset.provBorrar }),
      });
      pintarProveedores();
    };
  });
  caja.querySelectorAll("[data-prov-subir],[data-prov-bajar]").forEach((b) => {
    b.onclick = async () => {
      const id = b.dataset.provSubir || b.dataset.provBajar;
      provEstado = await api("/api/proveedores", {
        method: "POST",
        body: JSON.stringify({ accion: "mover", proveedor: id, direccion: b.dataset.provSubir ? "arriba" : "abajo" }),
      });
      pintarProveedores();
    };
  });
  caja.querySelectorAll("[data-prov-toggle]").forEach((b) => {
    b.onclick = async () => {
      const p = d.proveedores.find((x) => x.id === b.dataset.provToggle);
      provEstado = await api("/api/proveedores", {
        method: "POST",
        body: JSON.stringify({ accion: "activar", proveedor: p.id, activo: !p.activo }),
      });
      pintarProveedores();
    };
  });
}

async function agregarProveedor() {
  const proveedor = $("#provSel").value;
  const clave = $("#provClave").value.trim();
  const etiqueta = $("#provEtiqueta").value.trim();
  const modelo = $("#provModelo").value.trim();
  const cat = (provEstado?.catalogo || []).find((c) => c.id === proveedor);
  const sinClave = !!cat?.sinClave;

  if (!sinClave && !clave) { toast("Falta la API key"); $("#provClave").focus(); return; }
  if (proveedor === "custom" && !modelo) { toast("Para un proveedor propio indica el modelo"); return; }

  const btn = $("#bProvAgregar");
  btn.disabled = true; btn.textContent = "PROBANDO…";
  try {
    provEstado = await api("/api/proveedores", {
      method: "POST",
      body: JSON.stringify({ accion: "agregar", proveedor, clave, etiqueta, modelo }),
    });
    const idx = (provEstado.proveedores.find((p) => p.id === proveedor)?.claves.length || 1) - 1;
    const r = await api("/api/proveedores/probar", {
      method: "POST",
      body: JSON.stringify({ proveedor, indice: idx }),
    });
    if (r.resultado.ok) {
      toast(`Conectado: ${r.resultado.modelo} (${r.resultado.ms} ms)`);
      sonar("exito");
      $("#provClave").value = ""; $("#provEtiqueta").value = ""; $("#provModelo").value = "";
    } else {
      toast("Guardada, pero falló la prueba: " + r.resultado.error.slice(0, 100));
      sonar("fallo");
    }
    provEstado = await api("/api/proveedores");
    pintarProveedores();
    actualizarClavesHUD();
  } catch (e) {
    toast("Error: " + e.message);
    sonar("fallo");
  } finally {
    btn.disabled = false; btn.textContent = "GUARDAR Y PROBAR";
  }
}

function actualizarClavesHUD() {
  const el = $("#sbClaves");
  if (!el || !provEstado) return;
  el.textContent = provEstado.configurado
    ? `${provEstado.disponibles}/${provEstado.totalClaves} APIs`
    : "SIN API";
  el.classList.toggle("alerta", !provEstado.configurado);
}

async function revisarProveedores() {
  try {
    provEstado = await api("/api/proveedores");
    actualizarClavesHUD();
    if (location.hash === "#prov") { abrirProveedores(true); return; }
    if (!provEstado.configurado) {
      setTimeout(() => {
        abrirProveedores(true);
        toast("Conecta tu API para que la flota pueda trabajar");
      }, 1200);
    }
  } catch {}
}

// ---------- botones ----------
  $("#bZoomIn").onclick = () => { motor.zoomIn(); sonar("click"); };
  $("#bZoomOut").onclick = () => { motor.zoomOut(); sonar("click"); };
  $("#chatbar").onsubmit = (e) => { e.preventDefault(); enviarDesdeBarra(); };
  $("#bDespachar").onclick = despacharMision;
  $("#bContratarConfirmar").onclick = contratarAgente;
  $("#bAdjuntarDirecto").onclick = () => $("#inputDirecto").click();
  $("#bChatToggle").onclick = (e) => {
    const log = $("#chatLog");
    const on = log.classList.toggle("expand");
    e.target.textContent = on ? "▼ ver menos" : "▲ ver más";
    sonar("click");
  };
  $("#inputDirecto").onchange = (e) => seleccionarAdjuntos(e.target, "adjuntosDirectos", "#adjDirectosLista");
  $("#misionArchivos").onchange = (e) => seleccionarAdjuntos(e.target, "adjuntos", "#misionAdjLista");
  $("#bAgregarSubtarea").onclick = agregarSubtarea;

// ---------- voz: dictar la tarea y enviarla ----------
let vozRecon = null;
let vozEscuchando = false;
let vozAutoEnviar = true;

function soporteVoz() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

function pintarEstadoVoz(on) {
  const b = $("#cbVoz");
  if (!b) return;
  b.classList.toggle("on", !!on);
  b.setAttribute("aria-pressed", on ? "true" : "false");
  b.title = on ? "Escuchando… pulsa para cancelar" : "Dictar la tarea por voz";
  $("#chatbar")?.classList.toggle("escuchando", !!on);
  const hint = $("#cbHint");
  if (hint) {
    hint.textContent = on
      ? "ESCUCHANDO · habla con naturalidad. Se envía sola al terminar."
      : "El Almirante reparte el trabajo entre la tripulación.";
  }
}

function cancelarVoz() {
  try { vozRecon?.stop(); } catch {}
  vozEscuchando = false;
  pintarEstadoVoz(false);
}

function conectarVoz() {
  const btn = $("#cbVoz");
  if (!btn) return;

  if (!soporteVoz()) {
    btn.classList.add("sin-soporte");
    btn.title = "Este navegador no dicta por voz. Usa Chrome o Edge, o adjunta un audio.";
    btn.onclick = () => {
      toast("Este navegador no reconoce voz. Abre la base en Chrome o Edge, o adjunta un audio.");
      $("#misionArchivos")?.click();
    };
    return;
  }

  const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;

  btn.onclick = () => {
    if (vozEscuchando) { cancelarVoz(); sonar("click"); return; }

    const t = $("#cbTexto");
    vozRecon = new Reco();
    vozRecon.lang = "es-CO";
    vozRecon.continuous = false;
    vozRecon.interimResults = true;
    vozRecon.maxAlternatives = 1;

    let final = "";
    let base = (t?.value || "").trim();

    vozRecon.onstart = () => {
      vozEscuchando = true;
      pintarEstadoVoz(true);
      sonar("abrir");
    };

    vozRecon.onresult = (e) => {
      let parcial = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) final += r[0].transcript;
        else parcial += r[0].transcript;
      }
      if (t) {
        t.value = [base, (final + parcial).trim()].filter(Boolean).join(" ");
        ajustarAltoBarra();
      }
    };

    vozRecon.onerror = (e) => {
      vozEscuchando = false;
      pintarEstadoVoz(false);
      const motivo = {
        "not-allowed": "El navegador bloqueó el micrófono. Permite el acceso y reintenta.",
        "service-not-allowed": "El navegador bloqueó el micrófono. Permite el acceso y reintenta.",
        "no-speech": "No escuché nada. Pulsa el micrófono y habla más cerca.",
        "audio-capture": "No encuentro un micrófono conectado.",
        network: "Sin conexión para el dictado. Revisa la red.",
      }[e.error] || `No pude dictar (${e.error}).`;
      toast(motivo);
      sonar("fallo");
    };

    vozRecon.onend = () => {
      vozEscuchando = false;
      pintarEstadoVoz(false);
      const texto = ($("#cbTexto")?.value || "").trim();
      if (!texto) return;
      sonar("exito");
      if (vozAutoEnviar) {
        setTimeout(() => enviarDesdeBarra(), 350);
      } else {
        toast("Dictado listo. Pulsa ➤ para enviarlo.");
      }
    };

    try {
      vozRecon.start();
    } catch (err) {
      toast("No pude abrir el micrófono: " + err.message);
    }
  };

  // mantener pulsado = dictar sin enviar automáticamente
  let tPulsacion = 0;
  btn.addEventListener("pointerdown", () => { tPulsacion = Date.now(); });
  btn.addEventListener("pointerup", () => {
    vozAutoEnviar = Date.now() - tPulsacion < 700;
  });

  // atajo: Ctrl + M
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && (e.key === "m" || e.key === "M")) {
      e.preventDefault();
      btn.click();
    }
  });
}

// ---------- menú de opciones ----------
  const menuPop = $("#menuPop");
  $("#menuBtn").onclick = (e) => {
    e.stopPropagation();
    menuPop.classList.toggle("open");
    $("#menuBtn").classList.toggle("on", menuPop.classList.contains("open"));
    sonar("click");
  };
  document.addEventListener("click", (e) => {
    if (!menuPop.contains(e.target) && e.target !== $("#menuBtn")) {
      menuPop.classList.remove("open");
      $("#menuBtn").classList.remove("on");
    }
  });
  window.addEventListener("perfil-guardado", () => {
    // solo se recarga cuando el perfil cambia de verdad (otra cuenta o un
    // cuartel recién creado); editar el perfil actual no debe reiniciar la app
    const pf = perfil();
    if (!pf) return;
    const clave = "aurora_ultimo_perfil_render";
    let previo = "";
    try { previo = sessionStorage.getItem(clave) || ""; } catch {}
    try { sessionStorage.setItem(clave, pf.id); } catch {}
    if (previo && previo !== pf.id) setTimeout(() => location.reload(), 350);
  });
  // cambio de cuenta desde "Cambiar de perfil": se reaplica sin recargar
  window.addEventListener("perfil-cambiado", () => {
    const pf = perfil();
    if (!pf) return;
    try { sessionStorage.setItem("aurora_ultimo_perfil_render", pf.id); } catch {}
    aplicarPerfilTema();
    aplicarPerfilAFlota();
    renderRoster();
    toast(`Bienvenido, ${pf.nombre}`);
  });

  // barra de salas: botones grandes y con nombre, en vez de un <select> pequeño
  const barraSalas = $("#navSalas");
  if (barraSalas) {
    for (const [id, s] of Object.entries(SALAS)) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.sala = id;
      b.textContent = s.corto || s.nombre;
      b.title = `Ir a ${s.nombre}`;
      b.onclick = () => irASala(id);
      barraSalas.appendChild(b);
    }
  }

  const accionesMenu = {
    escuadron: () => abrirPersonalizacion(1),
    miPerfil: () => abrirPersonalizacion(3),
    tutorial: () => abrirPersonalizacion(0),
    cambiarPerfil: cerrarSesion,
    noche: () => { motor.noche = !motor.noche; sonar("click"); },
    sonido: () => {
      const on = !audioActivo();
      audioOn(on);
      if (on) sonar("seleccion");
    },
    equipo: () => { abrirTab("equipo"); renderEquipo(); sonar("click"); },
    contratar: () => { $("#modalContratar").classList.add("on"); sonar("abrir"); },
    tareas: abrirTareas,
    historial: abrirHistorial,
    guia: () => { $("#modalGuia").classList.add("on"); sonar("ayuda"); },
    conexion: abrirConexion,
    proveedores: () => abrirProveedores(),
    ajustes: abrirAjustes,
  };
  $$("#menuPop button").forEach((b) => {
    b.onclick = () => {
      const fn = accionesMenu[b.dataset.menu];
      if (fn) fn();
      menuPop.classList.remove("open");
      $("#menuBtn").classList.remove("on");
    };
  });

  $("#navSala").onchange = (e) => {
    const id = e.target.value;
    if (id) irASala(id);
    e.target.value = "";
  };
  $("#bCentrar").onclick = () => { motor.centrar(); $("#crumbSala").textContent = "PUENTE"; sonar("click"); };
  $("#bProvAgregar").onclick = agregarProveedor;
  $("#cxCopiarTodas").onclick = copiarEnlaceMovil;
  conectarBarra();
  conectarVoz();
  conectarTareas();
  $("#bProvRefresh").onclick = () => abrirProveedores(true);
  $("#bEquipoEnviar").onclick = enviarEquipo;
  $("#bContinuarMision").onclick = abrirContinuacion;
  $("#ajAuditRefresh").onclick = cargarAuditoria;
  $("#ajGuardar").onclick = guardarAjustes;
  $("#ajRestaurar").onclick = restaurarAjustes;
  $("#bEnviar").onclick = enviar;

  $("#mandoToggle").onclick = (e) => {
    e.stopPropagation();
    const m = $("#mando");
    m.classList.toggle("min");
    m.classList.remove("expand");
    $("#mandoToggle").textContent = m.classList.contains("min") ? "ver" : "ocultar";
    sonar("click");
  };
  // en móvil la barra arranca colapsada y se abre al tocar la cabecera
  if (window.matchMedia("(max-width:700px)").matches) {
    const m = $("#mando");
    m.classList.remove("min");
    $("#mandoToggle").textContent = "ver";
  }
  $(".mando-head").addEventListener("click", (e) => {
    if (e.target.id === "mandoToggle") return;
    const m = $("#mando");
    const abierto = m.classList.toggle("expand");
    $("#mandoToggle").textContent = abierto ? "ocultar" : "ver";
    sonar("click");
  });

  $("#bLimpiar").onclick = () => {
    const id = estado.seleccionado;
    if (!id) return;
    chats[id] = [];
    renderChat(id);
    sonar("cerrar");
  };

  $("#sClose").onclick = () => {
    $("#side").classList.remove("on");
    for (const e of motor.entidades) e.sel = false;
    estado.seleccionado = null;
    renderRoster();
    sonar("cerrar");
  };

  $$(".tab").forEach((t) => {
    t.onclick = () => { abrirTab(t.dataset.tab); sonar("click"); };
  });

  // navegación móvil: vista + modal según la acción
  $$(".mobile-nav button").forEach((b) => {
    b.onclick = () => {
      const m = b.dataset.m;
      if (m === "mapa") {
        $("#side").classList.remove("on");
        motor.setPanel(false);
      } else if (m === "mision") abrirNuevaMision();
      else if (m === "equipo") { abrirTab("equipo"); renderEquipo(); }
      else if (m === "historial") abrirHistorial();
      else if (m === "guia") $("#modalGuia").classList.add("on");
      sonar("click");
    };
  });

  $$("[data-cerrar]").forEach((b) => {
    b.onclick = () => {
      $("#" + b.dataset.cerrar).classList.remove("on");
      sonar("cerrar");
    };
  });

  $("#bannerOk").onclick = () => {
    $("#banner").classList.remove("on");
    sonar("cerrar");
  };
  $("#bannerVer").onclick = () => {
    const id = $("#banner").dataset.mision;
    $("#banner").classList.remove("on");
    abrirHistorial().then(() => {
      if (id) {
        const item = document.querySelector(`.hist-item[data-id="${id}"]`);
        if (item) item.click();
      }
    });
  };

  $("#bContinuarMision").onclick = abrirContinuacion;
  $("#bBorrarHistorial").onclick = async () => {
    if (!confirm("¿Borrar todo el historial de misiones?")) return;
    try {
      await api("/api/historial", { method: "DELETE" });
      await cargarHistorial();
      await cargarResumen();
      toast("Historial borrado");
      sonar("cerrar");
    } catch (e) {
      toast("Error: " + e.message);
    }
  };

  $("#orden").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      enviar();
    }
  });
  $("#equipoTexto").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      enviarEquipo();
    }
  });

  // ejemplos de misión
  const EJEMPLOS = [
    "Resume tres ideas clave para un informe ejecutivo",
    "Prepara un checklist de revisión para un proyecto",
    "Audita qué archivos de la base tienen datos sensibles",
    "Prepara un resumen ejecutivo del estado de la base",
    "Busca en el proyecto cualquier clave o token expuesto",
  ];
  const cont = $("#ejemplos");
  EJEMPLOS.forEach((t) => {
    const b = document.createElement("button");
    b.className = "ej";
    b.textContent = t;
    b.onclick = () => {
      $("#misionTexto").value = t;
      sonar("click");
    };
    cont.appendChild(b);
  });

  // primer gesto: activar audio
  const desbloquear = () => {
    activarAudio();
    document.removeEventListener("pointerdown", desbloquear);
  };
  document.addEventListener("pointerdown", desbloquear);

  setInterval(reloj, 1000);
  reloj();
  setInterval(cargarGasto, 25000);
  setInterval(cargarResumen, 30000);
  revisarProveedores();
  setInterval(actualizarClavesHUD, 45000);

boot();
