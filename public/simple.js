// ===== MODO FÁCIL =====
// Una pantalla con tres acciones: escribir, hablar, enviar.
// No sustituye a la interfaz completa: solo la oculta y usa sus mismos botones.

// Por defecto la app abre en modo fácil: cualquiera puede usarla desde el primer
// arranque. El modo completo queda a un clic y se recuerda entre sesiones.
const CLAVE = "aurora_modo_facil";
const GUARDADO = localStorage.getItem(CLAVE);
const ACTIVO = GUARDADO === null ? true : GUARDADO !== "0";

const FRASES = {
  "EN ESPERA": "Listo para ayudarte.",
  "PLANIFICANDO": "Pensando…",
  "EN CURSO": "Trabajando…",
  "CONSOLIDANDO": "Preparando el informe…",
  "COMPLETADA": "Listo ✅",
  "PARCIAL": "Listo, con avisos ⚠️",
  "FALLIDA": "No se pudo hacer ❌",
};

function crear() {
  if (document.getElementById("simpleUI")) return document.getElementById("simpleUI");
  const box = document.createElement("section");
  box.id = "simpleUI";
  box.className = "simple-ui";
  box.innerHTML = `
    <div class="simple-top">
      <div class="simple-title">¿QUÉ QUIERES QUE HAGA LA FLOTA?</div>
      <button class="simple-cambiar" id="simpleCambiar" type="button">Ver modo completo</button>
    </div>
    <textarea id="simpleTexto" class="simple-texto" rows="2"
      placeholder="Escribe aquí. Ejemplo: Crea una carpeta que se llama hola"></textarea>
    <div class="simple-botones">
      <button class="simple-btn" id="simpleVoz" type="button">🎤 HABLAR</button>
      <button class="simple-btn" id="simpleFoto" type="button">📎 FOTO</button>
      <button class="simple-btn pri" id="simpleEnviar" type="button">➤ ENVIAR</button>
      <button class="simple-btn" id="simpleInforme" type="button">📄 INFORME</button>
    </div>
    <div class="simple-estado" id="simpleEstado">Listo para ayudarte.</div>
    <div class="simple-ayuda">1. Escribe o habla &nbsp;·&nbsp; 2. Pulsa ENVIAR &nbsp;·&nbsp; 3. Espera el informe</div>
    <div class="simple-aviso" id="simpleAviso"></div>
    <div class="simple-reporte" id="simpleReporte"></div>`;
  document.body.appendChild(box);
  return box;
}

function aviso(texto) {
  const el = document.getElementById("simpleAviso");
  if (!el) return;
  el.textContent = texto;
  el.classList.add("on");
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => el.classList.remove("on"), 6000);
}

function conectar() {
  const box = crear();
  const texto = box.querySelector("#simpleTexto");
  const estado = box.querySelector("#simpleEstado");
  const enviar = box.querySelector("#simpleEnviar");

  texto.addEventListener("input", () => {
    const real = document.getElementById("cbTexto");
    if (real) real.value = texto.value;
  });

  enviar.addEventListener("click", () => {
    const t = texto.value.trim();
    if (!t) { aviso("Primero escribe lo que quieres, o pulsa HABLAR."); texto.focus(); return; }
    const real = document.getElementById("cbTexto");
    if (!real) { aviso("La base aún está cargando. Espera un momento."); return; }
    real.value = t;
    real.dispatchEvent(new Event("input", { bubbles: true }));
    document.getElementById("cbEnviar")?.click();
    texto.value = "";
    aviso("Misión enviada. Mira el estado aquí abajo.");
  });

  box.querySelector("#simpleVoz").addEventListener("click", () => {
    const voz = document.getElementById("cbVoz");
    if (!voz) return;
    voz.click();
    aviso("Escuchando… Habla normal y luego pulsa ENVIAR.");
  });

  box.querySelector("#simpleFoto").addEventListener("click", () => {
    document.getElementById("cbAdjuntar")?.click();
  });

  box.querySelector("#simpleInforme").addEventListener("click", () => {
    document.querySelector('[data-menu="historial"]')?.click();
  });

  box.querySelector("#simpleCambiar").addEventListener("click", () => {
    localStorage.setItem(CLAVE, "0");
    location.reload();
  });

  const pintar = () => {
    const real = document.getElementById("mandoEstado")?.textContent?.trim() || "EN ESPERA";
    estado.innerHTML = `<b>${FRASES[real] || real}</b>`;
    const ocupado = document.getElementById("cbEnviar")?.disabled;
    enviar.disabled = !!ocupado;
  };
  const objetivo = document.getElementById("mandoEstado");
  if (objetivo && typeof MutationObserver !== "undefined") {
    new MutationObserver(pintar).observe(objetivo, { childList: true, characterData: true, subtree: true });
  }
  setInterval(pintar, 1000);
  pintar();

  // El informe llega ya redactado; aquí solo se resume en palabras simples.
  let ultimoInforme = "";
  window.addEventListener("aurora:informe", (ev) => {
    ultimoInforme = String(ev?.detail?.texto || "");
  });
  window.addEventListener("aurora:fin", (ev) => {
    mostrarInforme(ultimoInforme, ev?.detail?.estado || "");
  });
}

// Traduce el informe técnico a algo legible: estado, qué pasó y evidencia real.
function mostrarInforme(crudo, estadoFinal) {
  const caja = document.getElementById("simpleReporte");
  if (!caja) return;
  const texto = String(crudo || "").trim();
  const estadoReal = String(estadoFinal || "").toUpperCase() || "COMPLETADA";
  const titulo = FRASES[estadoReal] || estadoReal;

  if (texto.length < 20) {
    caja.innerHTML = `<div class="simple-reporte-titulo">${titulo}</div>
      <p class="simple-reporte-p">La flota terminó sin un informe detallado.</p>`;
    caja.classList.add("on");
    return;
  }

  const lineas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const evidencia = lineas
    .filter((l) => /EVIDENCIA|creada|creado|ejecutable creado|Carpeta creada|Archivo creado/i.test(l))
    .slice(0, 4);
  const resumen = lineas
    .find((l) => /^QUÉ SE HIZO|^QUE SE HIZO/i.test(l))
    ?.replace(/^QUÉ SE HIZO:?|^QUE SE HIZO:?/i, "")
    .trim();

  caja.innerHTML = `
    <div class="simple-reporte-titulo">${esc(titulo)}</div>
    ${resumen ? `<p class="simple-reporte-p">${esc(resumen)}</p>` : ""}
    ${evidencia.length ? `<ul class="simple-reporte-lista">${evidencia.map((e) => `<li>${esc(e.replace(/^EVIDENCIA:?\s*/i, ""))}</li>`).join("")}</ul>` : ""}
    <details class="simple-reporte-mas"><summary>Ver todo el detalle</summary><pre>${esc(texto.slice(0, 4000))}</pre></details>`;
  caja.classList.add("on");
}

function esc(t) {
  return String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}

if (ACTIVO) {
  document.body.classList.add("modo-facil");
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", conectar);
  else conectar();
} else {
  // En modo completo queda un acceso visible para volver al modo fácil.
  const volver = () => {
    localStorage.setItem(CLAVE, "1");
    location.reload();
  };
  const poner = () => {
    if (document.getElementById("simpleVolver")) return;
    const b = document.createElement("button");
    b.id = "simpleVolver";
    b.type = "button";
    b.textContent = "Modo fácil";
    b.title = "Interfaz muy sencilla";
    b.style.cssText = "position:fixed;right:10px;bottom:52px;z-index:800;border:1px solid rgba(160,205,235,.3);background:rgba(8,20,34,.9);color:#9ef0f6;border-radius:9px;padding:7px 10px;font:11px Segoe UI,sans-serif;cursor:pointer";
    b.onclick = volver;
    document.body.appendChild(b);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", poner);
  else poner();
}
