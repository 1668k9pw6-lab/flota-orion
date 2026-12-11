// ===== PERFIL LOCAL / ACCESO / BIENVENIDA =====
// Todo se guarda en localStorage del navegador: no hay cuenta en la nube ni
// secretos en el repositorio. Cada persona tiene su propio cuartel en su equipo.

import { canvasAvatar, fijarAvatar } from "./avatares.js";
import { sonar } from "./audio.js";

const $ = (s) => document.querySelector(s);

export const COLORES_BASE = ["#5ce1e6", "#e8b923", "#ff6b6b", "#a5b4fc", "#5cf5a0", "#e879f9", "#ff9d5c", "#6cb8ff"];
const UNIFORMES = ["#1b2740", "#14384a", "#24351d", "#3a2240", "#2b2b3e", "#4a2b2b"];
const ACENTOS = ["#e8b923", "#5ce1e6", "#ff6b6b", "#a5b4fc", "#5cf5a0", "#e879f9"];
const CABEZAS = ["plato", "gorra", "casco_antena", "auriculares", "casco_tactico", "capucha"];

// ---------- escuadrones precreados ----------
export const ESCUADRONES = [
  {
    id: "clasico", icono: "⚓", nombre: "TRIPULACIÓN CLÁSICA",
    desc: "El equipo original de la flota: mando, rumbo, máquinas, señales, registro y vigilancia.",
    agentes: [
      { id: "almirante", nombre: "ALMIRANTE", rol: "Mando y orquestación", especialidad: "estrategia", color: "#e8b923" },
      { id: "navegante", nombre: "NAVEGANTE", rol: "Investigación y rutas", especialidad: "investigacion", color: "#4fa3d1" },
      { id: "ingeniero", nombre: "INGENIERO", rol: "Sistema y automatización", especialidad: "tecnico", color: "#7fb069" },
      { id: "comunicaciones", nombre: "COMUNICACIONES", rol: "Redacción y señales", especialidad: "redaccion", color: "#c77dba" },
      { id: "intendencia", nombre: "INTENDENCIA", rol: "Registro y logística", especialidad: "datos", color: "#e08e5f" },
      { id: "vigia", nombre: "VIGÍA", rol: "Vigilancia y alertas", especialidad: "monitoreo", color: "#e05f5f" },
    ],
  },
  {
    id: "exploradores", icono: "🧭", nombre: "EXPLORADORES",
    desc: "Para investigar, contrastar fuentes y convertir hallazgos en informes claros.",
    agentes: [
      { id: "almirante", nombre: "DIRECTOR", rol: "Coordinación de investigación", especialidad: "estrategia", color: "#e8b923" },
      { id: "navegante", nombre: "RASTREADOR", rol: "Búsqueda y fuentes", especialidad: "investigacion", color: "#4fa3d1" },
      { id: "vigia", nombre: "OBSERVADOR", rol: "Detección de cambios", especialidad: "monitoreo", color: "#e05f5f" },
      { id: "comunicaciones", nombre: "REDACTOR", rol: "Informes y síntesis", especialidad: "redaccion", color: "#c77dba" },
      { id: "intendencia", nombre: "ARCHIVISTA", rol: "Clasificación de datos", especialidad: "datos", color: "#e08e5f" },
    ],
  },
  {
    id: "negocios", icono: "📊", nombre: "ESTADO MAYOR",
    desc: "Equipo de oficina: planificación, finanzas, clientes, operaciones y reporting.",
    agentes: [
      { id: "almirante", nombre: "GERENTE", rol: "Dirección y decisiones", especialidad: "estrategia", color: "#e8b923" },
      { id: "intendencia", nombre: "CONTADOR", rol: "Números e inventario", especialidad: "datos", color: "#e08e5f" },
      { id: "comunicaciones", nombre: "CUENTAS", rol: "Clientes y propuestas", especialidad: "redaccion", color: "#c77dba" },
      { id: "ingeniero", nombre: "OPERACIONES", rol: "Procesos y herramientas", especialidad: "tecnico", color: "#7fb069" },
      { id: "vigia", nombre: "AUDITOR", rol: "Riesgos y control", especialidad: "monitoreo", color: "#e05f5f" },
    ],
  },
  {
    id: "creativos", icono: "🎨", nombre: "TALLER CREATIVO",
    desc: "Para escribir, diseñar campañas, generar ideas y pulir el tono de marca.",
    agentes: [
      { id: "almirante", nombre: "DIRECTOR CREATIVO", rol: "Concepto y dirección", especialidad: "estrategia", color: "#e8b923" },
      { id: "comunicaciones", nombre: "COPYWRITER", rol: "Textos y tono", especialidad: "redaccion", color: "#e879f9" },
      { id: "navegante", nombre: "INVESTIGADOR", rol: "Referencias y tendencias", especialidad: "investigacion", color: "#4fa3d1" },
      { id: "ingeniero", nombre: "PRODUCTOR", rol: "Implementación y formato", especialidad: "tecnico", color: "#5cf5a0" },
      { id: "vigia", nombre: "CRÍTICO", rol: "Revisión y detalles", especialidad: "monitoreo", color: "#ff6b6b" },
    ],
  },
  {
    id: "tecnico", icono: "🛠", nombre: "BRIGADA TÉCNICA",
    desc: "Código, infraestructura, pruebas y despliegue. Orientada a proyectos de software.",
    agentes: [
      { id: "almirante", nombre: "TECH LEAD", rol: "Arquitectura y reparto", especialidad: "estrategia", color: "#e8b923" },
      { id: "ingeniero", nombre: "DESARROLLADOR", rol: "Código y automatización", especialidad: "tecnico", color: "#7fb069" },
      { id: "vigia", nombre: "QA", rol: "Pruebas y errores", especialidad: "monitoreo", color: "#e05f5f" },
      { id: "intendencia", nombre: "DOCS", rol: "Documentación y datos", especialidad: "datos", color: "#e08e5f" },
      { id: "comunicaciones", nombre: "RELEASE", rol: "Notas y despliegue", especialidad: "redaccion", color: "#c77dba" },
    ],
  },
];

// ----------厚 stored data ----------
const KEY_PF = "aurora_perfiles_v2";
const KEY_ACT = "aurora_perfil_activo_v2";
const KEY_INTRO = "aurora_intro_vista_v1";
const PIELES = ["#f0d3b6", "#e9bd93", "#d8a072", "#b57b50", "#8a5a3c", "#5d3a2a"];
const PELOS = ["#151519", "#3a2a20", "#6b4423", "#a97142", "#c9c3bb", "#5b4a7a"];
const EMBLEMAS = ["⚓", "🛰", "★", "◆", "✦", "⚔", "◎", "🦅"];

const hashPin = (s) => {
  let h = 2166136261;
  for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
};

const uid = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const avatarDefault = (genero = "hombre") => ({
  genero,
  piel: PIELES[1],
  pelo: PELOS[0],
  corte: genero === "mujer" ? "gorra" : "plato",
  uniforme: genero === "mujer" ? "#3b2b54" : "#1b2740",
  acento: "#e8b923",
  barba: false,
  accesorio: "ninguno",
});

function perfilNuevo(nombre, squad = ESCUADRONES[0]) {
  return {
    id: uid(),
    nombre: String(nombre || "Comandante").trim().slice(0, 28),
    pin: "",
    creado: Date.now(),
    avatar: avatarDefault("hombre"),
    capitan: { ...avatarDefault("hombre"), nombre: "ALMIRANTE" },
    base: { nombre: "BASE AURORA", lema: "SECTOR 7 · OPERATIVO", color: "#5ce1e6", emblema: "⚓" },
    escuadron: squad.id,
    agentes: squad.agentes.map((a) => ({ ...a })),
    agentesCustom: [],
    tutorialVisto: false,
  };
}

function leerPerfiles() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY_PF) || "[]");
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}
function escribirPerfiles(lista) {
  try { localStorage.setItem(KEY_PF, JSON.stringify(lista)); } catch {}
}

let activo = null;
let onCrearAgentes = null;
let resolverAcceso = null;
let resolverWizard = null;
let borrador = null;
let paso = 0;
let modo = "nuevo";
let introTimer = null;

export const perfil = () => activo;
export const ESCUADRONES_PUBLICOS = ESCUADRONES;

export function guardarPerfil() {
  if (!activo) return;
  const lista = leerPerfiles();
  const i = lista.findIndex((p) => p.id === activo.id);
  if (i >= 0) lista[i] = activo; else lista.push(activo);
  escribirPerfiles(lista);
  try { localStorage.setItem(KEY_ACT, activo.id); } catch {}
}

/** Aplica nombre, colores y avatares del perfil a la interfaz. */
export function aplicarPerfilTema() {
  if (!activo) return;
  const b = activo.base || {};
  document.documentElement.style.setProperty("--cyan", b.color || "#5ce1e6");
  const tit = $("#tHeaderTitulo");
  if (tit) tit.textContent = b.nombre || "BASE AURORA";
  const sub = $("#hSub");
  if (sub) sub.textContent = b.lema || "SECTOR 7 · OPERATIVO";
  const crumb = $("#crumb");
  if (crumb) crumb.innerHTML = `${esc(b.nombre || "BASE AURORA")}<span>›</span>${esc(b.lema || "SECTOR 7")}<span>›</span><b id="crumbSala">PUENTE</b>`;
  const emblem = $("#hEmblema");
  if (emblem) emblem.textContent = b.emblema || "⚓";
  document.title = `${b.nombre || "BASE AURORA"} · Flota Orion`;

  // avatares del usuario y del capitán
  fijarAvatar("__usuario__", { ...activo.avatar, nombre: activo.nombre, rango: "Comandante" });
  fijarAvatar("__capitan__", { ...activo.capitan, nombre: activo.capitan?.nombre || "ALMIRANTE", rango: "Capitán" });
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- interfaz ----------
const ESTILOS = `
.pf-ui{position:fixed;inset:0;z-index:9000;background:radial-gradient(circle at 50% 18%,#12283c 0,#070d16 55%,#04070d 100%);
  display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;color:var(--txt,#dceaff);font-family:var(--sans,system-ui,sans-serif)}
.pf-ui[hidden]{display:none}
.pf-card{width:min(760px,100%);max-height:calc(100vh - 32px);overflow:auto;background:rgba(9,17,29,.96);
  border:1px solid #27405a;border-radius:18px;box-shadow:0 30px 90px #000b,0 0 0 1px #5ce1e614 inset;padding:22px}
.pf-logo{font-size:32px;text-align:center;filter:drop-shadow(0 0 14px #5ce1e6aa)}
.pf-h1{text-align:center;font:600 20px/1.2 var(--sans,system-ui);letter-spacing:.12em;margin:10px 0 4px}
.pf-sub{text-align:center;font:11px var(--mono,monospace);color:#6f88a8;letter-spacing:.06em;margin-bottom:20px}
.pf-perfiles{display:grid;gap:8px;margin-bottom:14px}
.pf-perfil{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid #223950;border-radius:12px;
  background:#0c1727;cursor:pointer;transition:.15s;text-align:left;color:inherit;width:100%}
.pf-perfil:hover{border-color:#5ce1e6aa;background:#12243a}
.pf-perfil b{display:block;font-size:13px}
.pf-perfil small{display:block;font:10px var(--mono,monospace);color:#6f88a8;margin-top:2px}
.pf-btn{border:0;border-radius:10px;padding:10px 16px;cursor:pointer;font:600 12px var(--sans,system-ui);
  background:linear-gradient(180deg,#7ee9ef,#31b6c4);color:#04141a;transition:.15s}
.pf-btn:hover{filter:brightness(1.1)}
.pf-btn.sec{background:#14263a;color:#b9d3e8;border:1px solid #2a4661}
.pf-btn.warn{background:#3a1e24;color:#ff9b9b;border:1px solid #5b2b35}
.pf-row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:12px}
.pf-pin{display:flex;gap:6px;justify-content:center;margin-top:10px}
.pf-pin input{width:44px;height:46px;text-align:center;font:600 20px var(--mono,monospace);
  background:#0c1727;border:1px solid #2a4661;border-radius:9px;color:inherit}
.pf-pass{display:none;padding:12px;text-align:center;border-top:1px solid #1d3247;margin-top:12px}
.pf-pass.on{display:block}
.pf-error{color:#ff8b8b;font:11px var(--mono,monospace);min-height:16px;text-align:center}

.pf-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px}
.pf-h2{font:600 17px var(--sans,system-ui);letter-spacing:.06em}
.pf-pasos{display:flex;gap:5px;margin:10px 0 18px}
.pf-pasos i{height:4px;flex:1;border-radius:4px;background:#1e3247}
.pf-pasos i.on{background:#5ce1e6}
.pf-step{display:none}
.pf-step.on{display:block}
.pf-label{display:block;font:10px var(--mono,monospace);letter-spacing:.1em;color:#7b96b5;margin:12px 0 6px;text-transform:uppercase}
.pf-input{width:100%;box-sizing:border-box;background:#0b1524;border:1px solid #2a4661;border-radius:10px;
  padding:11px 12px;color:inherit;font:14px var(--sans,system-ui);outline:none}
.pf-input:focus{border-color:#5ce1e6}
textarea.pf-input{min-height:64px;resize:vertical}
.pf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px}
.pf-opc{border:1px solid #263e57;border-radius:12px;background:#0d1929;color:inherit;padding:12px;
  cursor:pointer;text-align:left;transition:.15s}
.pf-opc:hover,.pf-opc.on{border-color:#5ce1e6;background:#122b3e}
.pf-opc b{display:block;font-size:12px;margin-top:5px}
.pf-opc small{display:block;font:10px/1.5 var(--mono,monospace);color:#7b96b5;margin-top:4px}
.pf-opc .ic{font-size:20px}
.pf-swatch{display:inline-block;width:26px;height:26px;border-radius:50%;border:2px solid #0b1524;cursor:pointer}
.pf-swatch.on{outline:2px solid #fff;outline-offset:2px}
.pf-swatches{display:flex;gap:7px;flex-wrap:wrap}
.pf-chips{display:flex;gap:6px;flex-wrap:wrap}
.pf-chip{border:1px solid #2a4661;background:#0d1929;color:#a9c4de;border-radius:20px;padding:6px 12px;
  cursor:pointer;font:11px var(--mono,monospace)}
.pf-chip.on{background:#5ce1e6;color:#05131a;border-color:#5ce1e6}
.pf-avWrap{display:flex;align-items:center;gap:16px;flex-wrap:wrap;background:#0a1422;border:1px solid #1e3247;
  border-radius:14px;padding:14px;margin-bottom:6px}
.pf-avWrap canvas{image-rendering:pixelated;border-radius:10px;background:#0c1522;border:1px solid #2a4661}
.pf-avDatos{flex:1;min-width:180px}
.pf-lista{display:grid;gap:6px;margin-top:10px}
.pf-item{display:flex;align-items:center;gap:10px;background:#0d1929;border:1px solid #223950;border-radius:9px;padding:8px 10px}
.pf-item span{flex:1;font-size:12px}
.pf-item small{font:10px var(--mono,monospace);color:#7b96b5}
.pf-item .pf-input{flex:1;min-width:0;padding:7px 8px;font-size:11px}
.pf-item .pf-ag-rol{flex:1.4;color:#9fc4e0}
.pf-item button{background:none;border:0;color:#ff9b9b;cursor:pointer;font-size:16px;flex:0 0 22px}
.pf-nav{display:flex;justify-content:space-between;gap:10px;margin-top:20px;padding-top:14px;border-top:1px solid #1d3247}
.pf-basePrev{border:1px solid #27405a;border-radius:14px;padding:20px;text-align:center;background:linear-gradient(160deg,#102338,#080f19)}
.pf-basePrev .em{font-size:36px;filter:drop-shadow(0 0 12px currentColor)}
.pf-basePrev h3{margin:8px 0 2px;letter-spacing:.14em;font-size:18px}
.pf-basePrev p{margin:0;font:10px var(--mono,monospace);color:#7b96b5;letter-spacing:.1em}
.pf-check{display:flex;align-items:center;gap:8px;font:12px var(--sans,system-ui);color:#b9d3e8;margin-top:10px}
.pf-check input{accent-color:#5ce1e6;width:16px;height:16px}

/* ---- presentación cinematográfica ---- */
.pf-intro{position:fixed;inset:0;z-index:9500;overflow:hidden;cursor:pointer;
  background:radial-gradient(ellipse at 50% 55%,#10253a 0%,#060c17 45%,#02040a 100%)}
.pf-intro[hidden]{display:none}
.pf-intro::before{content:"";position:absolute;inset:-40%;opacity:.5;
  background:repeating-linear-gradient(115deg,transparent 0 22px,#5ce1e612 22px 23px,transparent 23px 60px);
  animation:pfWarp 2.4s linear infinite}
@keyframes pfWarp{from{transform:translate3d(0,0,0)}to{transform:translate3d(-120px,180px,0)}}
.pf-intro .stars{position:absolute;inset:0;
  background-image:radial-gradient(1px 1px at 12% 22%,#fff9,transparent),radial-gradient(1px 1px at 78% 14%,#9ff9,transparent),
    radial-gradient(2px 2px at 63% 72%,#fff8,transparent),radial-gradient(1px 1px at 28% 84%,#bdf9,transparent),
    radial-gradient(1px 1px at 91% 61%,#fff7,transparent),radial-gradient(1px 1px at 43% 38%,#fff6,transparent);
  background-size:100% 100%;animation:pfStars 9s ease-in-out infinite alternate}
@keyframes pfStars{from{opacity:.35;transform:scale(1)}to{opacity:.95;transform:scale(1.06)}}
.pf-intro .radar{position:absolute;left:50%;top:47%;width:min(74vw,620px);aspect-ratio:1;
  transform:translate(-50%,-50%);border-radius:50%;border:1px solid #5ce1e622;
  box-shadow:0 0 0 1px #5ce1e610 inset,0 0 80px #5ce1e61c inset}
.pf-intro .radar::before,.pf-intro .radar::after{content:"";position:absolute;inset:12%;border-radius:50%;
  border:1px dashed #5ce1e626;animation:pfSpin 12s linear infinite}
.pf-intro .radar::after{inset:30%;border-style:solid;border-color:#e8b92326;animation-duration:7s;animation-direction:reverse}
.pf-intro .sweep{position:absolute;left:50%;top:47%;width:min(74vw,620px);aspect-ratio:1;
  transform:translate(-50%,-50%);border-radius:50%;
  background:conic-gradient(from 0deg,transparent 0 78%,#5ce1e622 92%,#5ce1e655 100%);
  animation:pfSpin 3.4s linear infinite}
@keyframes pfSpin{to{transform:rotate(360deg)}}
.pf-intro .flota{position:absolute;left:50%;top:46%;width:min(70vw,560px);height:180px;
  transform:translate(-50%,-50%);opacity:0;animation:pfBarco 2.1s .25s cubic-bezier(.2,.8,.2,1) forwards}
.pf-intro .flota svg{width:100%;height:100%;filter:drop-shadow(0 0 22px #5ce1e677)}
@keyframes pfBarco{from{opacity:0;transform:translate(-50%,20%) scale(.86)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}
.pf-intro .copy{position:absolute;left:0;right:0;top:66%;text-align:center;padding:0 18px;z-index:2}
.pf-intro .copy h1{font:300 clamp(22px,6vw,52px)/1.1 var(--sans,system-ui);letter-spacing:.42em;
  text-indent:.42em;color:#eaf8ff;text-shadow:0 0 30px #5ce1e6aa;opacity:0;
  animation:pfReveal 1.4s 1.1s ease forwards}
.pf-intro .copy p{margin-top:10px;font:10px var(--mono);letter-spacing:.36em;color:#7fc9df;opacity:0;
  animation:pfReveal 1.4s 1.5s ease forwards}
@keyframes pfReveal{from{opacity:0;transform:translateY(14px);filter:blur(8px)}to{opacity:1;transform:none;filter:none}}
.pf-intro .linea{position:absolute;left:50%;top:82%;transform:translateX(-50%);width:min(60vw,420px);height:2px;
  background:#5ce1e622;overflow:hidden}
.pf-intro .linea i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--cta),#5ce1e6);
  animation:pfCargar 3.2s .2s ease forwards}
@keyframes pfCargar{to{width:100%}}
.pf-intro .saltar{position:absolute;right:18px;top:18px;z-index:3;border:1px solid #5ce1e644;
  background:#0a1624aa;color:#a8d8e8;border-radius:20px;padding:8px 14px;
  font:10px var(--mono);letter-spacing:.1em;cursor:pointer}
.pf-intro .pulsa{position:absolute;left:50%;bottom:6%;transform:translateX(-50%);z-index:3;
  font:9px var(--mono);letter-spacing:.24em;color:#6d9eb5;opacity:0;animation:pfReveal 1s 2.5s ease forwards}
@media(max-width:620px){.pf-intro .flota{height:120px}.pf-intro .copy{top:62%}.pf-intro .linea{top:78%}}
@media(max-width:620px){.pf-ui{padding:8px}.pf-card{padding:16px;max-height:calc(100vh - 16px);border-radius:14px}
  .pf-h1{font-size:17px}.pf-grid{grid-template-columns:1fr}.pf-btn{padding:10px 12px;flex:1}
  .pf-avWrap{gap:10px}.pf-avWrap canvas{width:64px;height:64px}}
`;

function ensureEstilos() {
  if (document.getElementById("pfEstilos")) return;
  const s = document.createElement("style");
  s.id = "pfEstilos";
  s.textContent = ESTILOS;
  document.head.appendChild(s);
}

function plantilla() {
  let root = document.getElementById("perfilApp");
  if (root) return root;
  root = document.createElement("div");
  root.id = "perfilApp";
  root.className = "pf-ui";
  root.innerHTML = `
    <div class="pf-intro" id="pfIntro" hidden>
      <div class="stars"></div><div class="radar"></div><div class="sweep"></div>
      <div class="flota">
        <svg viewBox="0 0 560 180" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g stroke="#5ce1e6" stroke-width="2" fill="#0b1b2c">
            <path d="M40 118 L482 118 L520 96 L482 74 L40 74 Z" fill="#102235"/>
            <path d="M40 74 L520 96 L40 118 Z" fill="#163247" opacity=".8"/>
            <path d="M96 74 L96 40 L210 40 L210 74" fill="#13283b"/>
            <path d="M210 74 L210 52 L300 52 L300 74" fill="#0f2133"/>
            <path d="M120 118 L120 156 L440 156 L440 118 Z" fill="#091624"/>
            <path d="M40 156 L520 156 L486 174 L74 174 Z" fill="#07121e"/>
          </g>
          <g fill="#e8b923"><rect x="112" y="46" width="8" height="8"/><rect x="132" y="46" width="8" height="8"/>
            <rect x="152" y="46" width="8" height="8"/><rect x="172" y="46" width="8" height="8"/></g>
          <g fill="#5ce1e6"><rect x="226" y="58" width="7" height="7"/><rect x="242" y="58" width="7" height="7"/>
            <rect x="258" y="58" width="7" height="7"/><rect x="274" y="58" width="7" height="7"/></g>
          <g stroke="#ffb020" stroke-width="1.5" opacity=".8">
            <path d="M160 118 L160 148 M200 118 L200 148 M240 118 L240 148 M280 118 L280 148 M320 118 L320 148 M360 118 L360 148 M400 118 L400 148"/>
          </g>
        </svg>
      </div>
      <div class="copy"><h1>BASE AURORA</h1><p>FLOTA ORION · SECTOR 7 · OPERATIVO</p></div>
      <div class="linea"><i></i></div>
      <div class="pulsa">PULSA PARA CONTINUAR</div>
      <button class="saltar" id="pfSaltar">SALTAR INTRO ›</button>
    </div>
    <div class="pf-card">
      <div id="pfLogin">
        <div class="pf-logo">⚓</div>
        <div class="pf-h1">ACCESO AL CUARTEL</div>
        <div class="pf-sub">ELIGE TU PERFIL PARA ENTRAR A LA BASE</div>
        <div class="pf-perfiles" id="pfListaPerfiles"></div>
        <div class="pf-pass" id="pfPass">
          <div class="pf-sub">PIN DE ACCESO · 4 DÍGITOS</div>
          <div class="pf-pin" id="pfPin"></div>
          <div class="pf-error" id="pfPinError"></div>
          <button class="pf-btn sec" id="pfPinOk">ENTRAR</button>
        </div>
        <div class="pf-row">
          <button class="pf-btn" id="pfNuevo">+ CREAR PERFIL</button>
          <button class="pf-btn sec" id="pfInvitado">ENTRAR COMO INVITADO</button>
        </div>
        <div class="pf-error" id="pfLoginError"></div>
      </div>

      <div id="pfWizard" hidden>
        <div class="pf-head">
          <div class="pf-h2" id="pfTitulo">BIENVENIDA</div>
          <button class="pf-btn sec" id="pfCerrar">SALIR</button>
        </div>
        <div class="pf-pasos" id="pfPasos"></div>

        <section class="pf-step on" data-step="0">
          <div class="pf-logo">🛰️</div>
          <div class="pf-h1">BIENVENIDO A BORDO</div>
          <div class="pf-sub">TU BASE, TUS AGENTES, TUS REGLAS</div>
          <p style="font-size:13px;line-height:1.6;color:#a9c4de">
            En menos de un minuto tendrás tu cuartel listo: elige una tripulación o crea la tuya,
            diseña tu avatar y decide cómo se llama tu base. Todo queda guardado en este navegador.
          </p>
          <label class="pf-label">¿CÓMO TE LLAMAN?</label>
          <input class="pf-input" id="pfNombre" maxlength="28" placeholder="Tu nombre o apodo" autocomplete="off">
          <label class="pf-label">PIN DE ACCESO (OPCIONAL, 4 DÍGITOS)</label>
          <input class="pf-input" id="pfPinNuevo" maxlength="4" inputmode="numeric" placeholder="Déjalo vacío si no quieres PIN">
        </section>

        <section class="pf-step" data-step="1">
          <div class="pf-h1">ELIGE TU TRIPULACIÓN</div>
          <div class="pf-sub">GRUPOS LISTOS PARA USAR O EMPIEZA DE CERO</div>
          <div class="pf-grid" id="pfEscuadrones"></div>
          <div class="pf-grid" style="margin-top:10px">
            <button class="pf-opc" data-squad="custom">
              <span class="ic">✚</span><b>CREAR AGENTES DESDE CERO</b>
              <small>Define nombre, rol y especialidad de cada uno.</small>
            </button>
          </div>
        </section>

        <section class="pf-step" data-step="2">
          <div class="pf-h1">CREA TUS AGENTES</div>
          <div class="pf-sub">HASTA 7 AGENTES · SE GUARDAN EN TU CUARTEL</div>
          <div class="pf-grid">
            <div><label class="pf-label">NOMBRE</label><input class="pf-input" id="pfAgNombre" maxlength="30" placeholder="Ej: ANALISTA"></div>
            <div><label class="pf-label">ROL</label><input class="pf-input" id="pfAgRol" maxlength="60" placeholder="Ej: Análisis de datos"></div>
            <div><label class="pf-label">ESPECIALIDAD</label><input class="pf-input" id="pfAgEsp" maxlength="200" placeholder="Qué sabe hacer bien"></div>
          </div>
          <div class="pf-row"><button class="pf-btn sec" id="pfAgAdd">+ AÑADIR AGENTE</button></div>
          <div class="pf-lista" id="pfAgLista"></div>
          <div class="pf-error" id="pfAgError"></div>
        </section>

        <section class="pf-step" data-step="3">
          <div class="pf-h1">TU AVATAR</div>
          <div class="pf-sub">QUIEN DA LAS ÓRDENES AL CAPITÁN</div>
          <div class="pf-avWrap">
            <canvas id="pfAvCanvas" width="128" height="128"></canvas>
            <div class="pf-avDatos">
              <label class="pf-label">GÉNERO</label>
              <div class="pf-chips" id="pfGen"><button class="pf-chip on" data-v="hombre">HOMBRE</button><button class="pf-chip" data-v="mujer">MUJER</button></div>
              <label class="pf-label">PIEL</label><div class="pf-swatches" id="pfPiel"></div>
              <label class="pf-label">PELO</label><div class="pf-swatches" id="pfPelo"></div>
              <label class="pf-label">CORTE / CASCO</label>
              <div class="pf-chips" id="pfCorte"></div>
              <label class="pf-label">UNIFORME</label><div class="pf-swatches" id="pfUniforme"></div>
              <label class="pf-label">COLOR DE MANDO</label><div class="pf-swatches" id="pfAcento"></div>
              <label class="pf-check"><input type="checkbox" id="pfBarba"> Barba</label>
            </div>
          </div>
        </section>

        <section class="pf-step" data-step="4">
          <div class="pf-h1">TU CAPITÁN</div>
          <div class="pf-sub">EL AGENTE QUE RECIBE TUS ÓRDENES</div>
          <div class="pf-avWrap">
            <canvas id="pfCapCanvas" width="128" height="128"></canvas>
            <div class="pf-avDatos">
              <label class="pf-label">NOMBRE DEL CAPITÁN</label>
              <input class="pf-input" id="pfCapNombre" maxlength="28" placeholder="ALMIRANTE">
              <label class="pf-label">GÉNERO</label>
              <div class="pf-chips" id="pfCapGen"><button class="pf-chip on" data-v="hombre">HOMBRE</button><button class="pf-chip" data-v="mujer">MUJER</button></div>
              <label class="pf-label">PIEL</label><div class="pf-swatches" id="pfCapPiel"></div>
              <label class="pf-label">PELO</label><div class="pf-swatches" id="pfCapPelo"></div>
              <label class="pf-label">UNIFORME</label><div class="pf-swatches" id="pfCapUniforme"></div>
              <label class="pf-label">SEÑAL</label><div class="pf-swatches" id="pfCapAcento"></div>
              <label class="pf-check"><input type="checkbox" id="pfCapBarba"> Barba</label>
            </div>
          </div>
        </section>

        <section class="pf-step" data-step="5">
          <div class="pf-h1">TU CUARTEL</div>
          <div class="pf-sub">NOMBRE, LEMA Y COLOR DE LA BASE</div>
          <div class="pf-basePrev" id="pfBasePrev">
            <div class="em" id="pfBaseEm">⚓</div><h3 id="pfBaseNombre">BASE AURORA</h3><p id="pfBaseLema">SECTOR 7 · OPERATIVO</p>
          </div>
          <div class="pf-grid">
            <div><label class="pf-label">NOMBRE DE LA BASE</label><input class="pf-input" id="pfBaseNombreI" maxlength="30"></div>
            <div><label class="pf-label">LEMA</label><input class="pf-input" id="pfBaseLemaI" maxlength="44"></div>
          </div>
          <label class="pf-label">EMBLEMA</label><div class="pf-chips" id="pfBaseEmblemas"></div>
          <label class="pf-label">COLOR PRINCIPAL</label><div class="pf-swatches" id="pfBaseColores"></div>
        </section>

        <section class="pf-step" data-step="6">
          <div class="pf-logo">✅</div>
          <div class="pf-h1">TODO LISTO</div>
          <div class="pf-sub" id="pfResumen">Tu cuartel está preparado.</div>
          <p style="font-size:13px;line-height:1.6;color:#a9c4de" id="pfResumenTxt"></p>
          <label class="pf-check"><input type="checkbox" id="pfNoTutorial"> No volver a mostrar el tutorial</label>
        </section>

        <div class="pf-nav">
          <button class="pf-btn sec" id="pfAtras">ATRÁS</button>
          <button class="pf-btn" id="pfSig">SIGUIENTE</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(root);
  return root;
}

function pintarSwatches(contenedor, colores, actual, cb) {
  contenedor.innerHTML = "";
  for (const c of colores) {
    const b = document.createElement("button");
    b.className = "pf-swatch" + (c.toLowerCase() === String(actual).toLowerCase() ? " on" : "");
    b.style.background = c;
    b.title = c;
    b.onclick = () => { cb(c); pintarSwatches(contenedor, colores, c, cb); sonar("click"); };
    contenedor.appendChild(b);
  }
}

function pintarChips(contenedor, valores, actual, cb) {
  contenedor.innerHTML = "";
  for (const v of valores) {
    const b = document.createElement("button");
    b.className = "pf-chip" + (v.v === actual ? " on" : "");
    b.textContent = v.t;
    b.onclick = () => { cb(v.v); pintarChips(contenedor, valores, v.v, cb); sonar("click"); };
    contenedor.appendChild(b);
  }
}

function pintarAvatarPreview(canvas, datos, id) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  fijarAvatar(id, datos);
  const c = canvasAvatar(id, 128);
  ctx.drawImage(c, 0, 0, 128, 128);
}

// ---------- presentación cinematográfica ----------
function introVista() {
  try { return localStorage.getItem(KEY_INTRO) === "1"; } catch { return false; }
}

function marcarIntroVista() {
  try { localStorage.setItem(KEY_INTRO, "1"); } catch {}
}

function cerrarIntro() {
  const root = plantilla();
  const intro = root.querySelector("#pfIntro");
  if (!intro || intro.hidden) return;
  clearTimeout(introTimer);
  introTimer = null;
  intro.hidden = true;
  const card = root.querySelector(".pf-card");
  if (card) card.hidden = false;
  marcarIntroVista();
  sonar("seleccion");
}

function mostrarIntro() {
  if (introVista()) return false;
  const root = plantilla();
  const intro = root.querySelector("#pfIntro");
  if (!intro) return false;
  root.hidden = false;
  root.querySelector(".pf-card").hidden = true;
  intro.hidden = false;
  intro.focus?.();
  // avance automático para que la app nunca quede bloqueada
  introTimer = setTimeout(cerrarIntro, 7200);
  sonar("abrir");
  return true;
}

function renderLogin() {
  const root = plantilla();
  const lista = root.querySelector("#pfListaPerfiles");
  lista.innerHTML = "";
  const perfiles = leerPerfiles();
  for (const p of perfiles) {
    const b = document.createElement("button");
    b.className = "pf-perfil";
    b.innerHTML = `<span style="width:38px;height:38px;display:inline-block;overflow:hidden;border-radius:9px;background:#0b1524"></span>
      <span style="flex:1"><b>${esc(p.nombre)}</b><small>${esc(p.base?.nombre || "BASE AURORA")} · ${p.pin ? "CON PIN" : "SIN PIN"}</small></span>`;
    const holder = b.firstChild;
    fijarAvatar("__login_" + p.id, p.avatar || avatarDefault());
    holder.appendChild(canvasAvatar("__login_" + p.id, 38));
    b.onclick = () => abrirPin(p);
    lista.appendChild(b);
  }
  if (!perfiles.length) {
    const d = document.createElement("div");
    d.className = "pf-sub";
    d.textContent = "Aún no hay perfiles. Crea el primero para empezar.";
    lista.appendChild(d);
  }
}

let pinTarget = null;
function abrirPin(p) {
  const root = plantilla();
  const pass = root.querySelector("#pfPass");
  root.querySelector("#pfLoginError").textContent = "";
  if (!p.pin) { entrar(p); return; }
  pinTarget = p;
  pass.classList.add("on");
  const caja = root.querySelector("#pfPin");
  caja.innerHTML = "";
  for (let i = 0; i < 4; i++) {
    const inp = document.createElement("input");
    inp.maxLength = 1; inp.inputMode = "numeric";
    inp.oninput = () => { if (inp.value) inp.nextElementSibling?.focus(); };
    inp.onkeydown = (e) => {
      if (e.key === "Enter") { e.preventDefault(); root.querySelector("#pfPinOk").click(); }
      if (e.key === "Backspace" && !inp.value) inp.previousElementSibling?.focus();
    };
    caja.appendChild(inp);
  }
  caja.firstChild.focus();
}

function entrar(p) {
  activo = p;
  guardarPerfil();
  plantilla().hidden = true;
  aplicarPerfilTema();
  sonar("seleccion");
  // sin recargar la página: la app ya está montada y solo cambia el perfil
  window.dispatchEvent(new CustomEvent("perfil-guardado", { detail: p }));
  // el acceso se resuelve por el evento "perfil-guardado": aquí solo se cierra
  resolverAcceso = null;
}

// ---------- asistente ----------
const TITULOS = ["BIENVENIDA", "TRIPULACIÓN", "AGENTES", "TU AVATAR", "TU CAPITÁN", "TU CUARTEL", "LISTO"];
const ULTIMO = 6;

function irA(n) {
  paso = Math.max(0, Math.min(ULTIMO, n));
  const root = plantilla();
  root.querySelectorAll(".pf-step").forEach((s) => s.classList.toggle("on", +s.dataset.step === paso));
  root.querySelector("#pfTitulo").textContent = TITULOS[paso];
  root.querySelector("#pfAtras").style.display = paso === 0 ? "none" : "inline-block";
  root.querySelector("#pfSig").textContent = paso === ULTIMO ? "EMPEZAR" : "SIGUIENTE";
  root.querySelectorAll("#pfPasos i").forEach((e, i) => e.classList.toggle("on", i <= paso));
  if (paso === 2) renderAgentes();
  if (paso === 3) pintarAvatarPreview(root.querySelector("#pfAvCanvas"), borrador.avatar, "__pfAv");
  if (paso === 4) {
    root.querySelector("#pfCapNombre").value = borrador.capitan.nombre || "";
    pintarAvatarPreview(root.querySelector("#pfCapCanvas"), borrador.capitan, "__pfCap");
  }
  if (paso === 5) sincronizarCuartel();
  if (paso === 6) resumen();
}

function sincronizarCuartel() {
  const root = plantilla();
  const b = borrador.base;
  root.querySelector("#pfBaseNombreI").value = b.nombre;
  root.querySelector("#pfBaseLemaI").value = b.lema;
  root.querySelector("#pfBaseEm").textContent = b.emblema;
  root.querySelector("#pfBaseNombre").textContent = b.nombre;
  root.querySelector("#pfBaseLema").textContent = b.lema;
  root.querySelector("#pfBasePrev").style.color = b.color;
}

function resumen() {
  const root = plantilla();
  const cant = borrador.agentesCustom.length || (borrador.agentes || []).length;
  root.querySelector("#pfResumen").textContent = `${borrador.base.nombre} · ${cant} agentes · ${borrador.nombre}`;
  root.querySelector("#pfResumenTxt").textContent =
    `Tu avatar (${borrador.avatar.genero === "mujer" ? "mujer" : "hombre"}) dará las órdenes a ${borrador.capitan.nombre || "tu capitán"}. ` +
    `Tu cuartel y tu tripulación se guardan en este navegador y se aplican también en el móvil cuando abras la misma URL.`;
}

// Seleccionar una plantilla siembra el paso de agentes con copias editables.
// Así se puede partir de un grupo listo y quitar/renombrar a gusto, o crear
// uno desde cero pulsando "CREAR AGENTES DESDE CERO".
function elegirEscuadron(e) {
  if (!borrador || !e) return;
  borrador.escuadron = e.id;
  borrador.agentes = e.agentes.map((a) => ({ ...a }));
  borrador.agentesCustom = e.agentes.map((a) => ({ ...a }));
  sonar("seleccion");
  irA(2);
}

function renderEscuadrones() {
  const box = plantilla().querySelector("#pfEscuadrones");
  box.innerHTML = "";
  for (const e of ESCUADRONES) {
    const b = document.createElement("button");
    b.className = "pf-opc" + (borrador.escuadron === e.id ? " on" : "");
    b.dataset.squad = e.id;
    b.innerHTML = `<span class="ic">${e.icono}</span><b>${esc(e.nombre)}</b><small>${esc(e.desc)}<br>${e.agentes.length} agentes · editable</small>`;
    b.onclick = () => elegirEscuadron(e);
    box.appendChild(b);
  }
  const root = plantilla();
  const custom = root.querySelector('[data-squad="custom"]');
  if (custom) {
    custom.classList.toggle("on", borrador.escuadron === "custom");
    custom.onclick = () => {
      borrador.escuadron = "custom";
      borrador.agentes = [];
      borrador.agentesCustom = [];
      sonar("seleccion");
      renderAgentes();
      irA(2);
    };
  }
}

function renderAgentes() {
  const box = plantilla().querySelector("#pfAgLista");
  box.innerHTML = "";
  const lista = borrador.agentesCustom || [];
  if (!lista.length) {
    box.innerHTML = '<div class="pf-sub">Todavía no hay agentes. Añade al menos uno para continuar.</div>';
    return;
  }
  for (const [i, a] of lista.entries()) {
    const d = document.createElement("div");
    d.className = "pf-item";
    const nombre = document.createElement("input");
    nombre.className = "pf-input pf-ag-nombre";
    nombre.value = a.nombre;
    nombre.maxLength = 30;
    nombre.title = "Nombre del agente";
    nombre.oninput = () => { a.nombre = nombre.value; };
    const rol = document.createElement("input");
    rol.className = "pf-input pf-ag-rol";
    rol.value = a.rol || "";
    rol.maxLength = 60;
    rol.title = "Rol del agente";
    rol.oninput = () => { a.rol = rol.value; };
    const x = document.createElement("button");
    x.textContent = "×";
    x.title = "Quitar agente";
    x.onclick = () => {
      borrador.agentesCustom = borrador.agentesCustom.filter((_, j) => j !== i);
      borrador.escuadron = "custom";
      renderAgentes();
    };
    d.append(nombre, rol, x);
    box.appendChild(d);
  }
}

function abrirWizard(p) {
  const root = plantilla();
  root.hidden = false;
  root.querySelector("#pfLogin").hidden = true;
  root.querySelector("#pfWizard").hidden = false;
  root.querySelector("#pfPasos").innerHTML = TITULOS.map(() => "<i></i>").join("");
  borrador = JSON.parse(JSON.stringify(p));
  // perfiles antiguos: si no tenían copia editable, se siembra desde su grupo
  if (!borrador.agentesCustom?.length && borrador.agentes?.length) {
    borrador.agentesCustom = borrador.agentes.map((a) => ({ ...a }));
  }
  paso = 0;
  irA(0);
  renderEscuadrones();
  renderAgentes();
}

function cerrarWizard() {
  const root = plantilla();
  if (modo === "nuevo" && !activo) {
    root.hidden = true;
    root.querySelector("#pfLogin").hidden = false;
    root.querySelector("#pfWizard").hidden = true;
    renderLogin();
    if (resolverWizard) { const r = resolverWizard; resolverWizard = null; r(null); }
  } else {
    root.hidden = true;
    resolverAcceso = null;
    if (resolverWizard) { const r = resolverWizard; resolverWizard = null; r(activo); }
  }
}

async function finalizar() {
  const root = plantilla();
  if (borrador.escuadron === "custom") {
    const n = root.querySelector("#pfPinNuevo").value.trim();
    if (n && !/^\d{4}$/.test(n)) { root.querySelector("#pfPinError").textContent = "El PIN debe tener 4 dígitos"; return; }
  }
  const pinViejo = root.querySelector("#pfPinNuevo").value.trim();
  if (pinViejo && /^\d{4}$/.test(pinViejo)) borrador.pin = hashPin(pinViejo);
  borrador.nombre = (borrador.nombre || "Comandante").trim().slice(0, 28);
  if (modo !== "nuevo" || activo) borrador.id = activo?.id || borrador.id;
  borrador.tutorialVisto = root.querySelector("#pfNoTutorial").checked;

  // lo que el usuario dejó en el paso 2 es la tripulación final; los agentes
  // marcados como nuevos se contratan en el servidor una sola vez.
  const nuevos = (borrador.agentesCustom || []).filter((a) => a.nuevo);
  borrador.agentes = (borrador.agentesCustom || []).map(({ nuevo, ...a }) => a);
  if (nuevos.length && onCrearAgentes) {
    try { await onCrearAgentes(nuevos); } catch (e) { console.warn("No se pudieron crear agentes:", e.message); }
  }

  activo = borrador;
  guardarPerfil();
  aplicarPerfilTema();
  plantilla().hidden = true;
  sonar("seleccion");
  window.dispatchEvent(new CustomEvent("perfil-guardado", { detail: activo }));
  resolverAcceso = null;
  if (resolverWizard) { const r = resolverWizard; resolverWizard = null; r(activo); }
}

function cablear() {
  if (document.getElementById("pfCableado")) return;
  document.documentElement.dataset.pfCableado = "1";
  const tag = document.createElement("i"); tag.id = "pfCableado"; tag.hidden = true; document.body.appendChild(tag);
  const root = plantilla();

  const intro = root.querySelector("#pfIntro");
  intro.tabIndex = -1;
  intro.addEventListener("click", cerrarIntro);
  intro.querySelector("#pfSaltar").addEventListener("click", (e) => { e.stopPropagation(); cerrarIntro(); });
  intro.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cerrarIntro(); }
  });

  root.querySelector("#pfNuevo").onclick = () => { modo = "nuevo"; abrirWizard(perfilNuevo("", ESCUADRONES[0])); sonar("abrir"); };
  root.querySelector("#pfInvitado").onclick = () => { entrar(perfilNuevo("Invitado", ESCUADRONES[0])); };
  root.querySelector("#pfPinOk").onclick = () => {
    const vals = [...root.querySelectorAll("#pfPin input")].map((i) => i.value).join("");
    if (!pinTarget) return;
    if (hashPin(vals) === pinTarget.pin) entrar(pinTarget);
    else { root.querySelector("#pfPinError").textContent = "PIN incorrecto"; root.querySelectorAll("#pfPin input").forEach((i) => i.value = ""); }
  };
  root.querySelector("#pfCerrar").onclick = cerrarWizard;
  root.querySelector("#pfAtras").onclick = () => irA(paso - 1);
  root.querySelector("#pfSig").onclick = async () => {
    if (paso === 0) borrador.nombre = root.querySelector("#pfNombre").value.trim() || "Comandante";
    if (paso === 2 && !borrador.agentesCustom.length) {
      root.querySelector("#pfAgError").textContent = "Añade al menos un agente para continuar";
      return;
    }
    if (paso === 6) { await finalizar(); return; }
    irA(paso + 1);
  };

  // las plantillas siempre llevan al paso editable de agentes
  root.querySelectorAll("#pfEscuadrones [data-squad]").forEach((b) => {
    b.onclick = () => elegirEscuadron(ESCUADRONES.find((x) => x.id === b.dataset.squad));
  });
  const customCard = root.querySelector('[data-squad="custom"]');
  if (customCard) customCard.onclick = () => {
    borrador.escuadron = "custom";
    borrador.agentes = [];
    borrador.agentesCustom = [];
    sonar("seleccion");
    renderAgentes();
    irA(2);
  };

  root.querySelector("#pfAgAdd").onclick = () => {
    const nombre = root.querySelector("#pfAgNombre").value.trim();
    if (!nombre) { root.querySelector("#pfAgError").textContent = "Escribe un nombre"; return; }
    if (borrador.agentesCustom.length >= 7) { root.querySelector("#pfAgError").textContent = "Máximo 7 agentes"; return; }
    borrador.escuadron = "custom";
    borrador.agentesCustom.push({
      id: "custom-" + Date.now().toString(36),
      nombre: nombre.toUpperCase(),
      rol: root.querySelector("#pfAgRol").value.trim() || "Apoyo especializado",
      especialidad: root.querySelector("#pfAgEsp").value.trim() || nombre,
      color: ACENTOS[borrador.agentesCustom.length % ACENTOS.length],
      nuevo: true,
    });
    root.querySelector("#pfAgNombre").value = "";
    root.querySelector("#pfAgRol").value = "";
    root.querySelector("#pfAgEsp").value = "";
    root.querySelector("#pfAgError").textContent = "";
    renderAgentes();
    sonar("seleccion");
  };

  // avatar del usuario
  const av = () => borrador.avatar;
  const repintarAv = () => pintarAvatarPreview(root.querySelector("#pfAvCanvas"), av(), "__pfAv");
  root.querySelectorAll("#pfGen .pf-chip").forEach((b) => b.onclick = () => {
    av().genero = b.dataset.v; av().corte = b.dataset.v === "mujer" ? "gorra" : "plato";
    root.querySelectorAll("#pfGen .pf-chip").forEach((x) => x.classList.toggle("on", x === b));
    pintarChips(root.querySelector("#pfCorte"), CABEZAS.map((v) => ({ v, t: v.replace("_", " ").toUpperCase() })), (borrador?.avatar?.corte) || CABEZAS[0], (v) => { if (borrador) { av().corte = v; repintarAv(); } });
    repintarAv(); sonar("click");
  });
  for (const [id, colores, clave, fn] of [["#pfPiel", PIELES, "piel", repintarAv], ["#pfPelo", PELOS, "pelo", repintarAv], ["#pfUniforme", UNIFORMES, "uniforme", repintarAv], ["#pfAcento", ACENTOS, "acento", repintarAv]]) {
    pintarSwatches(root.querySelector(id), colores, (borrador?.avatar?.[clave]) || colores[0], (c) => { if (borrador) { av()[clave] = c; fn(); } });
  }
  pintarChips(root.querySelector("#pfCorte"), CABEZAS.map((v) => ({ v, t: v.replace("_", " ").toUpperCase() })), (borrador?.avatar?.corte) || CABEZAS[0], (v) => { if (borrador) { av().corte = v; repintarAv(); } });
  root.querySelector("#pfBarba").onchange = (e) => { av().barba = e.target.checked; repintarAv(); };

  // capitán
  const cap = () => borrador.capitan;
  const repintarCap = () => pintarAvatarPreview(root.querySelector("#pfCapCanvas"), cap(), "__pfCap");
  root.querySelector("#pfCapNombre").oninput = (e) => cap().nombre = e.target.value.toUpperCase();
  root.querySelectorAll("#pfCapGen .pf-chip").forEach((b) => b.onclick = () => {
    cap().genero = b.dataset.v;
    root.querySelectorAll("#pfCapGen .pf-chip").forEach((x) => x.classList.toggle("on", x === b));
    repintarCap(); sonar("click");
  });
  for (const [id, colores, clave] of [["#pfCapPiel", PIELES, "piel"], ["#pfCapPelo", PELOS, "pelo"], ["#pfCapUniforme", UNIFORMES, "uniforme"], ["#pfCapAcento", ACENTOS, "acento"]]) {
    pintarSwatches(root.querySelector(id), colores, (borrador?.capitan?.[clave]) || colores[0], (c) => { if (borrador) { cap()[clave] = c; repintarCap(); } });
  }
  root.querySelector("#pfCapBarba").onchange = (e) => { cap().barba = e.target.checked; repintarCap(); };

  // cuartel
  root.querySelector("#pfBaseNombreI").oninput = (e) => { borrador.base.nombre = e.target.value.toUpperCase(); sincronizarCuartel(); };
  root.querySelector("#pfBaseLemaI").oninput = (e) => { borrador.base.lema = e.target.value.toUpperCase(); sincronizarCuartel(); };
  pintarChips(root.querySelector("#pfBaseEmblemas"), EMBLEMAS.map((v) => ({ v, t: v })), (borrador?.base?.emblema) || EMBLEMAS[0], (v) => { if (borrador) { borrador.base.emblema = v; sincronizarCuartel(); } });
  pintarSwatches(root.querySelector("#pfBaseColores"), COLORES_BASE, (borrador?.base?.color) || COLORES_BASE[0], (c) => { if (borrador) { borrador.base.color = c; sincronizarCuartel(); } });
}

/**
 * Punto de entrada antiguo (se mantiene por compatibilidad).
 * Si no hay perfil activo abre el asistente de creación y espera a que termine;
 * si la persona cancela devuelve null y quien llama decide qué hacer.
 */
export async function prepararPerfil({ onCrearAgentes = null } = {}) {
  onCrearAgentes = onCrearAgentesOverride(onCrearAgentes);
  ensureEstilos();
  plantilla();
  cablear();
  renderLogin();

  const guardado = leerPerfiles();
  const idActivo = (() => { try { return localStorage.getItem(KEY_ACT); } catch { return ""; } })();
  const previo = guardado.find((p) => p.id === idActivo);
  if (previo) { activo = previo; aplicarPerfilTema(); return activo; }

  return new Promise((resolve) => {
    resolverWizard = resolve;
    modo = "nuevo";
    abrirWizard(perfilNuevo("", ESCUADRONES[0]));
  });
}

/**
 * Abre el asistente para crear un cuartel desde cero y devuelve el perfil
 * creado (o null si se cancela). Lo usa la pantalla de acceso.
 */
export function crearPerfilAsistente({ perfil = null } = {}) {
  ensureEstilos();
  plantilla();
  cablear();
  modo = "nuevo";
  abrirWizard(perfil || perfilNuevo("", ESCUADRONES[0]));
  return new Promise((resolve) => { resolverWizard = resolve; });
}

function onCrearAgentesOverride(fn) { return fn; }

/** Abre el asistente para editar el perfil actual. */
export function abrirPersonalizacion(pasoInicial = 3) {
  if (!activo) return;
  ensureEstilos(); plantilla(); cablear();
  modo = "editar";
  abrirWizard(activo);
  irA(pasoInicial);
}

/**
 * Cierra la sesión: olvida el perfil activo (y la sesión de Firebase si la hay)
 * y vuelve a la pantalla de acceso sin recargar la página.
 */
export async function cerrarSesion() {
  try { localStorage.removeItem(KEY_ACT); } catch {}
  try {
    const { nubeDisponible, cargarSDK } = await import("./sesion.js");
    if (nubeDisponible()) {
      const s = await cargarSDK();
      await s.authMod.signOut(s.auth);
    }
  } catch {}
  const { mostrarAcceso, alEntrar } = await import("./acceso.js");
  activo = null;
  alEntrar((nuevo) => {
    if (!nuevo) return;
    activo = nuevo;
    aplicarPerfilTema();
    window.dispatchEvent(new CustomEvent("perfil-cambiado", { detail: nuevo }));
  });
  const nuevo = await mostrarAcceso();
  if (nuevo) {
    activo = nuevo;
    aplicarPerfilTema();
    window.dispatchEvent(new CustomEvent("perfil-cambiado", { detail: nuevo }));
  }
}
