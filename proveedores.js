// ===== POOL DE PROVEEDORES DE IA =====
// Cualquier persona puede usar su propia API. Se pueden declarar varios
// proveedores (OpenRouter, OpenAI, Groq, DeepSeek, Gemini, local...) y varias
// claves por proveedor. Cuando una clave se agota o falla, la siguiente entra
// sola: la misión no se corta.
//
// Configuración: datos/proveedores.json  (o variables de entorno)
// Todas las APIs hablan el dialecto OpenAI (/chat/completions), así que hay un
// solo camino de código para todas.

const fs = require("fs");
const path = require("path");

const { DATOS: DIR_DATOS } = require("./rutas.js");
if (!fs.existsSync(DIR_DATOS)) fs.mkdirSync(DIR_DATOS, { recursive: true });
const ARCHIVO = path.join(DIR_DATOS, "proveedores.json");

// ---------- catálogo de proveedores conocidos ----------
const CATALOGO = {
  openrouter: {
    nombre: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    // Los modelos :free tienen un límite diario compartido y se agotan rápido.
    // gpt-4o-mini es barato y responde aunque no queden free tokens.
    modelo: "openai/gpt-4o-mini",
    respaldos: [
      "google/gemini-2.5-flash-lite",
      "nvidia/nemotron-3-ultra-550b-a55b:free",
      "nvidia/nemotron-3.5-lightning:free",
    ],
    web: "https://openrouter.ai/keys",
    nota: "Una sola clave da acceso a cientos de modelos. Tiene modelos gratuitos.",
    cabeceras: { "HTTP-Referer": "http://localhost:4719", "X-Title": "Base Aurora" },
  },
  openai: {
    nombre: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    modelo: "gpt-4o-mini",
    respaldos: ["gpt-4.1-mini"],
    web: "https://platform.openai.com/api-keys",
    nota: "De pago por uso. gpt-4o-mini es el más económico.",
  },
  groq: {
    nombre: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    modelo: "llama-3.3-70b-versatile",
    respaldos: ["llama-3.1-8b-instant"],
    web: "https://console.groq.com/keys",
    nota: "Muy rápido y con capa gratuita generosa.",
  },
  deepseek: {
    nombre: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    modelo: "deepseek-chat",
    respaldos: ["deepseek-reasoner"],
    web: "https://platform.deepseek.com/api_keys",
    nota: "Muy barato, buen español.",
  },
  gemini: {
    nombre: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    modelo: "gemini-2.0-flash",
    respaldos: ["gemini-1.5-flash"],
    web: "https://aistudio.google.com/apikey",
    nota: "Capa gratuita amplia. Usa el endpoint compatible con OpenAI.",
  },
  mistral: {
    nombre: "Mistral",
    baseUrl: "https://api.mistral.ai/v1",
    modelo: "mistral-small-latest",
    respaldos: ["open-mistral-nemo"],
    web: "https://console.mistral.ai/api-keys",
    nota: "Capa gratuita limitada.",
  },
  together: {
    nombre: "Together AI",
    baseUrl: "https://api.together.xyz/v1",
    modelo: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    respaldos: ["meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo"],
    web: "https://api.together.xyz/settings/api-keys",
    nota: "Modelos abiertos alojados.",
  },
  cerebras: {
    nombre: "Cerebras",
    baseUrl: "https://api.cerebras.ai/v1",
    modelo: "llama-3.3-70b",
    respaldos: ["llama3.1-8b"],
    web: "https://cloud.cerebras.ai",
    nota: "Inferencia muy rápida con capa gratuita.",
  },
  xai: {
    nombre: "xAI (Grok)",
    baseUrl: "https://api.x.ai/v1",
    modelo: "grok-2-latest",
    respaldos: ["grok-beta"],
    web: "https://console.x.ai",
    nota: "Grok, de xAI. De pago por uso.",
  },
  ollama: {
    nombre: "Ollama (local)",
    baseUrl: "http://127.0.0.1:11434/v1",
    modelo: "llama3.1",
    respaldos: ["qwen2.5"],
    web: "https://ollama.com",
    nota: "Sin clave y sin costo: corre en tu propia máquina.",
    sinClave: true,
  },
};

// ---------- modelos con capacidad de ver / oír ----------
// El modelo de texto no sirve para una foto: hay que llamar a uno multimodal.
// Se prueban en orden hasta que uno responda.
const MODELOS_VISION = {
  openrouter: ["openai/gpt-4o-mini", "google/gemini-2.5-flash-lite", "anthropic/claude-3.5-haiku"],
  openai: ["gpt-4o-mini", "gpt-4.1-mini"],
  gemini: ["gemini-2.0-flash", "gemini-1.5-flash"],
  groq: ["meta-llama/llama-4-scout-17b-16e-instruct"],
};

// ---------- estado en memoria ----------
const RUNTIME = new Map(); // "proveedor::indice" -> {usos, fallos, agotadaHasta, ultimoError, ok}

let CFG = cargar();

function claveRuntime(prov, i) {
  const k = `${prov}::${i}`;
  if (!RUNTIME.has(k)) RUNTIME.set(k, { usos: 0, fallos: 0, agotadaHasta: 0, ultimoError: "", ok: null });
  return RUNTIME.get(k);
}

// ---------- carga de configuración ----------
function desdeEntorno() {
  const provs = {};
  const mapa = {
    openrouter: ["OPENROUTER_API_KEYS", "OPENROUTER_API_KEY"],
    openai: ["OPENAI_API_KEYS", "OPENAI_API_KEY"],
    groq: ["GROQ_API_KEYS", "GROQ_API_KEY"],
    deepseek: ["DEEPSEEK_API_KEYS", "DEEPSEEK_API_KEY"],
    gemini: ["GEMINI_API_KEYS", "GEMINI_API_KEY", "GOOGLE_API_KEY"],
    mistral: ["MISTRAL_API_KEYS", "MISTRAL_API_KEY"],
    cerebras: ["CEREBRAS_API_KEYS", "CEREBRAS_API_KEY"],
    xai: ["XAI_API_KEYS", "XAI_API_KEY"],
    together: ["TOGETHER_API_KEYS", "TOGETHER_API_KEY"],
    ollama: ["OLLAMA_MODEL"],
  };
  for (const [prov, vars] of Object.entries(mapa)) {
    for (const v of vars) {
      const raw = process.env[v];
      if (!raw) continue;
      if (prov === "ollama") {
        provs[prov] = { ...base(prov), modelo: raw, claves: [{ clave: "", etiqueta: "local" }] };
        break;
      }
      const claves = raw.split(",").map((s) => s.trim()).filter(Boolean).map((k, i) => ({
        clave: k,
        etiqueta: `entorno-${i + 1}`,
      }));
      if (claves.length) { provs[prov] = { ...base(prov), claves }; break; }
    }
  }
  return provs;
}

function base(id) {
  const c = CATALOGO[id] || { nombre: id, baseUrl: "", modelo: "", respaldos: [] };
  return {
    id,
    nombre: c.nombre,
    baseUrl: c.baseUrl,
    modelo: c.modelo,
    respaldos: c.respaldos || [],
    cabeceras: c.cabeceras || {},
    sinClave: !!c.sinClave,
    claves: [],
    activo: true,
  };
}

function cargar() {
  let guardado = null;
  try {
    guardado = JSON.parse(fs.readFileSync(ARCHIVO, "utf8"));
  } catch { /* primera vez */ }

  const delEntorno = desdeEntorno();
  if (!guardado || !guardado.proveedores || !Object.keys(guardado.proveedores).length) {
    const proveedores = { ...delEntorno };
    return {
      orden: Object.keys(proveedores),
      proveedores,
      presupuestoDiario: Number(process.env.FLOTA_PRESUPUESTO_DIARIO || 1),
      origen: Object.keys(delEntorno).length ? "entorno" : "vacio",
    };
  }

  // fusionar: lo guardado manda, el entorno rellena lo que falte
  const proveedores = { ...guardado.proveedores };
  for (const [id, p] of Object.entries(delEntorno)) {
    if (!proveedores[id] || !proveedores[id].claves?.length) proveedores[id] = p;
  }
  return {
    orden: (guardado.orden || Object.keys(proveedores)).filter((id) => proveedores[id]),
    proveedores,
    presupuestoDiario: guardado.presupuestoDiario ?? Number(process.env.FLOTA_PRESUPUESTO_DIARIO || 1),
    origen: "archivo",
  };
}

function guardar() {
  const limpio = { orden: CFG.orden, proveedores: {}, presupuestoDiario: CFG.presupuestoDiario };
  for (const [id, p] of Object.entries(CFG.proveedores)) {
    limpio.proveedores[id] = {
      id, nombre: p.nombre, baseUrl: p.baseUrl, modelo: p.modelo,
      respaldos: p.respaldos || [], cabeceras: p.cabeceras || {},
      sinClave: !!p.sinClave, activo: p.activo !== false,
      claves: (p.claves || []).map((c) => ({ clave: c.clave, etiqueta: c.etiqueta || "" })),
    };
  }
  fs.writeFileSync(ARCHIVO, JSON.stringify(limpio, null, 2), "utf8");
  try { fs.chmodSync(ARCHIVO, 0o600); } catch { /* windows */ }
}

// ---------- consulta ----------
function configurado() {
  return Object.values(CFG.proveedores).some(
    (p) => p.activo !== false && (p.sinClave || (p.claves || []).some((c) => c.clave))
  );
}

function listaOrdenada() {
  const ids = [...CFG.orden, ...Object.keys(CFG.proveedores).filter((id) => !CFG.orden.includes(id))];
  return ids.map((id) => CFG.proveedores[id]).filter(Boolean);
}

/** todas las combinaciones proveedor+clave disponibles, en orden de prioridad */
function candidatos() {
  const salida = [];
  for (const p of listaOrdenada()) {
    if (p.activo === false) continue;
    if (!p.baseUrl || !p.modelo) continue;
    const claves = p.sinClave ? [{ clave: "", etiqueta: "local" }] : (p.claves || []);
    claves.forEach((c, i) => {
      if (!p.sinClave && !c.clave) return;
      const rt = claveRuntime(p.id, i);
      if (rt.agotadaHasta > Date.now()) return;
      salida.push({ prov: p, clave: c, indice: i, rt });
    });
  }
  return salida;
}

/** elige el candidato menos usado (reparte la carga entre claves) */
function elegir() {
  const c = candidatos();
  if (!c.length) return null;
  c.sort((a, b) => a.rt.usos - b.rt.usos || a.rt.fallos - b.rt.fallos);
  return c[0];
}

function proximoReinicio() {
  let min = null;
  for (const v of RUNTIME.values()) {
    if (v.agotadaHasta > Date.now()) min = min === null ? v.agotadaHasta : Math.min(min, v.agotadaHasta);
  }
  return min ? new Date(min).toLocaleString("es-CO") : null;
}

function estado() {
  const proveedores = listaOrdenada().map((p) => ({
    id: p.id,
    nombre: p.nombre,
    baseUrl: p.baseUrl,
    modelo: p.modelo,
    respaldos: p.respaldos || [],
    sinClave: !!p.sinClave,
    activo: p.activo !== false,
    web: CATALOGO[p.id]?.web || "",
    nota: CATALOGO[p.id]?.nota || "",
    claves: (p.claves || []).map((c, i) => {
      const rt = claveRuntime(p.id, i);
      const viva = rt.agotadaHasta <= Date.now();
      return {
        etiqueta: c.etiqueta || `clave-${i + 1}`,
        pista: c.clave ? c.clave.slice(0, 8) + "…" + c.clave.slice(-4) : "—",
        usos: rt.usos,
        fallos: rt.fallos,
        estado: !viva ? "agotada" : rt.ultimoError ? "con-error" : rt.ok === null ? "sin-probar" : "ok",
        reinicio: !viva ? new Date(rt.agotadaHasta).toLocaleString("es-CO") : null,
        ultimoError: rt.ultimoError,
      };
    }),
  }));
  const cands = candidatos();
  return {
    configurado: configurado(),
    totalClaves: proveedores.reduce((n, p) => n + (p.sinClave ? 1 : p.claves.length), 0),
    disponibles: cands.length,
    agotado: cands.length === 0,
    reinicio: cands.length === 0 ? proximoReinicio() : null,
    proveedores,
    catalogo: Object.entries(CATALOGO).map(([id, c]) => ({ id, ...c })),
    presupuestoDiario: CFG.presupuestoDiario,
  };
}

// ---------- llamada ----------
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function clasificarError(mensaje, status) {
  const m = String(mensaje || "");
  // "This request's maximum cost exceeds your available credits" NO significa que
  // la clave esté agotada: significa que max_tokens pedía más de lo que cabe en el
  // saldo. Ese caso se resuelve bajando el techo, no retirando la clave una hora.
  // OpenRouter usa dos redacciones distintas para el mismo problema:
  //   "This request's maximum cost exceeds your available credits"
  //   "This request would exceed your available credits"
  // Tres redacciones distintas del mismo problema (pedir más salida de la que
  // cabe en el saldo). Ninguna significa que la clave esté agotada:
  //   "This request's maximum cost exceeds your available credits"
  //   "This request would exceed your available credits"
  //   "This request requires more credits, or fewer max_tokens. You requested up to N"
  const costoMaximo =
    /maximum cost exceeds|would exceed your available credits|exceed your available credits/i.test(m) ||
    /requires more credits|fewer max_tokens|you requested up to|max_tokens.*too large|lower max_tokens/i.test(m);
  const claveMala = status === 401 || /invalid.*api.*key|no auth|unauthorized/i.test(m);
  // Saldo insuficiente (403): la clave es válida, simplemente no alcanza para este
  // pedido. Se distingue de una clave inválida (401) y de una cuota agotada.
  const sinSaldo = status === 403 && !claveMala;
  // Tope del plan gratuito: OpenRouter limita el prompt total, no el saldo.
  // "Prompt tokens limit exceeded: 1586 > 984". No es clave mala ni cuota diaria:
  // se resuelve enviando menos contexto, así que se distingue para que el motor
  // pueda recortar el prompt en vez de rendirse.
  const promptLargo = /prompt tokens limit exceeded|prompt.*too long|context.*exceed/i.test(m);
  // "given your current in-flight requests" = hay otra petición en curso ocupando
  // el saldo. No es cuota agotada ni costo excesivo: hay que esperar y reintentar.
  const enVuelo = /in-?flight/i.test(m);
  const cuota = !costoMaximo && !promptLargo && (/free-models-per-day|free.*limit|insufficient.*quota|quota|exceeded.*limit|credit/i.test(m) || status === 402);
  const reintentable = status === 429 || status === 503 || status === 502 || /rate|limit|busy|overload|timeout|in-flight/i.test(m);
  return { cuota, claveMala, reintentable: reintentable || enVuelo, costoMaximo, enVuelo, sinSaldo, promptLargo, status };
}

async function llamarCandidato(cand, mensajes, sistema, maxTokens, temperatura, timeoutMs) {
  const { prov, clave, rt } = cand;
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), timeoutMs);
  const url = prov.baseUrl.replace(/\/$/, "") + "/chat/completions";
  const cabeceras = {
    "Content-Type": "application/json",
    ...(prov.cabeceras || {}),
  };
  if (clave.clave) cabeceras.Authorization = `Bearer ${clave.clave}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      signal: ctrl.signal,
      headers: cabeceras,
      body: JSON.stringify({
        model: prov.modelo,
        messages: [{ role: "system", content: sistema }, ...mensajes],
        max_tokens: maxTokens,
        temperature: temperatura,
      }),
    });

    const crudo = await res.text();
    let data = null;
    try { data = JSON.parse(crudo); } catch { /* no json */ }

    if (!res.ok || (data && data.error)) {
      const msg = data?.error?.message || data?.message || crudo.slice(0, 180) || `HTTP ${res.status}`;
      const cls = clasificarError(msg, res.status);
      const err = new Error(`${prov.nombre}: ${msg}`);
      err.cuota = cls.cuota;
      err.claveMala = cls.claveMala;
      err.reintentable = cls.reintentable;
      err.costoMaximo = !!cls.costoMaximo; // el llamador puede reintentar con menos tokens
      err.enVuelo = !!cls.enVuelo;         // otra petición en curso: esperar y reintentar
      // 403 = saldo insuficiente: la clave NO está mala ni agotada por cuota.
      // Marcarla como cuota la retiraba una hora y la flota se quedaba sin proveedor.
      err.sinSaldo = !!cls.sinSaldo;
      err.promptLargo = !!cls.promptLargo;
      err.cuota = cls.cuota && !cls.sinSaldo;
      if (cls.cuota || cls.claveMala) {
        // cuota agotada o clave inválida: sacar de circulación un rato
        const reset = Number(data?.error?.metadata?.headers?.["X-RateLimit-Reset"] || 0);
        rt.agotadaHasta = reset > Date.now() ? reset : Date.now() + (cls.claveMala ? 6 * 3600_000 : 3600_000);
      }
      // Un error de "costo máximo" no dice nada malo de la clave: la clave sirve,
      // solo se pidió demasiado. Marcarla como mala dejaría la flota sin proveedor
      // justo cuando se necesita reintentar con menos tokens.
      if (cls.costoMaximo || cls.enVuelo || cls.sinSaldo || cls.promptLargo) {
        rt.ultimoError = msg.slice(0, 160);
        throw err;
      }
      rt.fallos += 1;
      rt.ultimoError = msg.slice(0, 160);
      rt.ok = false;
      throw err;
    }

    const contenido = data?.choices?.[0]?.message?.content;
    if (!contenido || !String(contenido).trim()) {
      rt.fallos += 1;
      const err = new Error(`${prov.nombre}: respuesta vacía`);
      err.reintentable = true;
      throw err;
    }

    rt.usos += 1;
    rt.ok = true;
    rt.ultimoError = "";
    const motivo = data?.choices?.[0]?.finish_reason || "";
    return {
      texto: String(contenido).trim(),
      modelo: data.model || prov.modelo,
      tokens: data.usage?.total_tokens || 0,
      proveedor: prov.id,
      proveedorNombre: prov.nombre,
      clave: clave.etiqueta || `clave-${cand.indice + 1}`,
      // "length" = la respuesta se cortó por max_tokens. El llamador lo necesita
      // para no tomar un JSON de herramienta a medias como respuesta final.
      truncado: motivo === "length",
      motivo,
      maxTokens,
    };
  } catch (e) {
    if (e.name === "AbortError") {
      rt.fallos += 1;
      rt.ultimoError = "tiempo de espera agotado";
      const err = new Error(`${prov.nombre}: tiempo de espera agotado`);
      err.reintentable = true;
      throw err;
    }
    throw e;
  } finally {
    clearTimeout(to);
  }
}

/**
 * Llamada principal con failover en cascada:
 * recorre proveedores y claves en orden; si uno se agota, pasa al siguiente
 * sin preguntar nada. Devuelve también qué proveedor respondió.
 */
async function llamar(sistema, mensajes, { maxTokens = 2000, temperatura = 0.6, timeoutMs = 100000, intentosPorClave = 2 } = {}) {
  if (!configurado()) {
    const e = new Error("SIN_PROVEEDOR");
    e.sinProveedor = true;
    throw e;
  }

  let ultimo = null;
  let huboSaldo = false;
  let huboPromptLargo = false;
  const vistos = new Set();
  let vueltas = 0;

  while (vueltas++ < 40) {
    const cand = elegir();
    if (!cand) break;
    const marca = `${cand.prov.id}::${cand.indice}`;
    if (vistos.has(marca) && vistos.size >= candidatos().length) break;
    vistos.add(marca);

    for (let intento = 0; intento < intentosPorClave; intento++) {
      try {
        return await llamarCandidato(cand, mensajes, sistema, maxTokens, temperatura, timeoutMs);
      } catch (e) {
        ultimo = e;
        if (e.costoMaximo || e.sinSaldo) huboSaldo = true;
        if (e.promptLargo) huboPromptLargo = true;
        // Hay otra petición en curso ocupando el saldo: se espera y se reintenta
        // la MISMA clave, porque la clave no tiene nada de malo.
        if (e.enVuelo) {
          await esperar(1500 * (intento + 1));
          continue;
        }
        if (e.cuota || e.claveMala) break;           // clave muerta: siguiente
        if (!e.reintentable) break;                   // error de modelo: siguiente proveedor
        await esperar([900, 2200][intento] || 2200);
      }
    }
  }

  // El error de costo máximo se propaga tal cual (con su bandera) para que el
  // llamador pueda reintentar con menos tokens en vez de rendirse.
  if (ultimo && (ultimo.costoMaximo || ultimo.sinSaldo || ultimo.promptLargo)) throw ultimo;

  // Si hubo CUALQUIER rechazo por saldo en el recorrido, ese es el motivo real:
  // se propaga con su bandera en lugar de disfrazarlo de "cuota agotada". Si no,
  // el llamador deja de bajar el techo y la misión muere sin intentar más.
  if (huboSaldo) {
    const err = new Error(ultimo ? ultimo.message : "Sin saldo suficiente en el proveedor.");
    err.costoMaximo = true;
    err.sinSaldo = true;
    throw err;
  }
  if (huboPromptLargo) {
    const err = new Error(ultimo ? ultimo.message : "El prompt excede el límite del plan gratuito.");
    err.promptLargo = true;
    throw err;
  }

  // "Todas las claves fallaron o agotaron su cuota" se lanza cuando ninguna clave
  // quedó disponible. Pero si el motivo real fue un rechazo por saldo (403),
  // disfrazarlo de cuota hace que el llamador deje de bajar el techo y la misión
  // muere. Por eso el error de cuota conserva la bandera de costo.
  if (ultimo && /clave|cuota|key|rate|limit|quota|credit/i.test(ultimo.message)) {
    const err = new Error(
      `Todas las claves fallaron o agotaron su cuota. ${proximoReinicio() ? "Se reinician: " + proximoReinicio() + "." : ""} ` +
      `Añade otra API en Ajustes → Proveedores. Último error: ${ultimo.message}`
    );
    err.cuota = true;
    err.costoMaximo = !!ultimo.costoMaximo;
    err.sinSaldo = !!ultimo.sinSaldo;
    err.enVuelo = !!ultimo.enVuelo;
    throw err;
  }
  throw new Error(ultimo ? ultimo.message : "Ningún proveedor respondió");
}

/**
 * Llamada con un modelo concreto con capacidad de visión. Recorre proveedores y
 * claves igual que `llamar`, pero forzando los modelos multimodales del catálogo.
 */
async function llamarMultimodal(sistema, mensajes, { capacidad = "vision", maxTokens = 900, temperatura = 0.2, timeoutMs = 120000 } = {}) {
  if (!configurado()) {
    const e = new Error("SIN_PROVEEDOR");
    e.sinProveedor = true;
    throw e;
  }
  const mapa = MODELOS_VISION;
  let ultimo = null;

  for (const cand of candidatos()) {
    const lista = mapa[cand.prov.id];
    if (!lista || !lista.length) continue;
    for (const modelo of lista) {
      try {
        return await llamarCandidato(
          { ...cand, prov: { ...cand.prov, modelo } },
          mensajes, sistema, maxTokens, temperatura, timeoutMs
        );
      } catch (e) {
        ultimo = e;
        if (e.claveMala) break;          // clave muerta: siguiente proveedor
        if (e.cuota) break;              // sin saldo para esta capacidad
      }
    }
  }
  throw new Error(
    ultimo
      ? ultimo.message
      : "Ningún proveedor configurado puede ver imágenes. Añade una clave de OpenRouter, OpenAI o Gemini en Ajustes → API de IA."
  );
}

// ---------- pruebas y edición ----------
async function probar(provId, indice) {
  const prov = CFG.proveedores[provId];
  if (!prov) throw new Error("proveedor desconocido");
  const clave = prov.sinClave ? { clave: "", etiqueta: "local" } : prov.claves[indice];
  if (!clave) throw new Error("clave inexistente");
  const rt = claveRuntime(provId, indice);
  rt.agotadaHasta = 0;
  const t0 = Date.now();
  try {
    const r = await llamarCandidato(
      { prov, clave, indice, rt },
      [{ role: "user", content: "Responde solo: OK" }],
      "Eres un verificador. Contesta una sola palabra.",
      16, 0, 25000
    );
    return { ok: true, ms: Date.now() - t0, modelo: r.modelo, muestra: r.texto.slice(0, 60) };
  } catch (e) {
    return { ok: false, ms: Date.now() - t0, error: e.message };
  }
}

function agregar(provId, clave, etiqueta, opciones = {}) {
  const id = String(provId || "").trim();
  if (!id) throw new Error("falta el proveedor");
  const cat = CATALOGO[id] || {};
  if (!CFG.proveedores[id]) {
    CFG.proveedores[id] = {
      ...base(id),
      baseUrl: opciones.baseUrl || cat.baseUrl || "",
      modelo: opciones.modelo || cat.modelo || "",
    };
    CFG.orden.push(id);
  }
  const p = CFG.proveedores[id];
  if (opciones.baseUrl) p.baseUrl = opciones.baseUrl;
  if (opciones.modelo) p.modelo = opciones.modelo;
  p.activo = true;

  const limpia = String(clave || "").trim();
  if (!p.sinClave) {
    if (!limpia) throw new Error("falta la clave");
    if (!p.claves.some((c) => c.clave === limpia)) {
      p.claves.push({ clave: limpia, etiqueta: String(etiqueta || `clave-${p.claves.length + 1}`).slice(0, 40) });
    }
  }
  guardar();
  return estado();
}

function quitar(provId, indice) {
  const p = CFG.proveedores[provId];
  if (!p) throw new Error("proveedor desconocido");
  if (indice === undefined || indice === null) {
    delete CFG.proveedores[provId];
    CFG.orden = CFG.orden.filter((x) => x !== provId);
  } else {
    p.claves.splice(indice, 1);
    if (!p.claves.length) {
      delete CFG.proveedores[provId];
      CFG.orden = CFG.orden.filter((x) => x !== provId);
    }
  }
  guardar();
  return estado();
}

function mover(provId, direccion) {
  const i = CFG.orden.indexOf(provId);
  if (i < 0) return estado();
  const j = direccion === "arriba" ? i - 1 : i + 1;
  if (j < 0 || j >= CFG.orden.length) return estado();
  [CFG.orden[i], CFG.orden[j]] = [CFG.orden[j], CFG.orden[i]];
  guardar();
  return estado();
}

function alternar(provId, activo) {
  const p = CFG.proveedores[provId];
  if (!p) throw new Error("proveedor desconocido");
  p.activo = !!activo;
  guardar();
  return estado();
}

function fijarModelo(provId, modelo, respaldos) {
  const p = CFG.proveedores[provId];
  if (!p) throw new Error("proveedor desconocido");
  if (modelo) p.modelo = String(modelo).slice(0, 120);
  if (Array.isArray(respaldos)) p.respaldos = respaldos.map((m) => String(m).slice(0, 120)).slice(0, 4);
  guardar();
  return estado();
}

module.exports = {
  CATALOGO,
  MODELOS_VISION,
  __clasificarError: clasificarError,
  llamar,
  llamarMultimodal,
  elegir,
  estado,
  configurado,
  proximoReinicio,
  probar,
  agregar,
  quitar,
  mover,
  alternar,
  fijarModelo,
  recargar() { CFG = cargar(); return estado(); },
};
