// ===== MOTOR DE AGENTES REALES =====
// Cada agente: modelo propio, prompt de sistema, herramientas reales, memoria persistente.

const fs = require("fs");
const path = require("path");
const AJUSTES = require("./ajustes.js");
const SISTEMA = require("./sistema.js");
const IMAGEN = require("./imagen.js");
const MULTIMEDIA = require("./multimedia.js");
const HERRAMIENTAS_PC = require("./herramientas-pc.js");

// cerca de código para los bloques de gráfico
const FENCE = String.fromCharCode(96).repeat(3);

const { DATOS: DIR_DATA } = require("./rutas.js");
if (!fs.existsSync(DIR_DATA)) fs.mkdirSync(DIR_DATA, { recursive: true });

// ---------------- modelos ----------------
// La cuenta no tiene crédito, así que la flota corre con modelos gratuitos.
const MODELO_GRATIS = "nvidia/nemotron-3-ultra-550b-a55b:free";
const MODELO_GRATIS_2 = "nvidia/nemotron-3.5-lightning:free";

const MODELO_DEFECTO = MODELO_GRATIS;
const MODELO_PESADO = MODELO_GRATIS;
const MODELO_ECONOMICO = MODELO_GRATIS;

// cadena de respaldo si el principal falla
const CADENA_MODELOS = [MODELO_GRATIS, MODELO_GRATIS_2];

// ---------------- definición de agentes ----------------
const AGENTES = [
  {
    id: "almirante",
    nombre: "ALMIRANTE",
    rango: "Almirante",
    rol: "Mando y orquestación",
    modelo: MODELO_PESADO,
    icono: "⚓",
    color: "#d4af37",
    herramienta: "orquestar",
    sistema: `Eres el ALMIRANTE de la flota ORION, un sistema de agentes digitales.
Tu función: recibir la misión del usuario, descomponerla en tareas concretas y decidir qué agentes la ejecutan.

Agentes bajo tu mando:
- NAVEGANTE: investigación, búsqueda, verificación de fuentes, datos actuales
- INGENIERO: código, archivos, sistema, automatizaciones, revisión técnica
- COMUNICACIONES: redacción, formato, publicación, mensajes
- INTENDENCIA: organización, archivo, registro, auditoría de datos
- VIGÍA: monitoreo, detección de cambios, alertas
- HACKER: seguridad ofensiva, OSINT, credenciales, exploits, rastreo, acceso a lo que nadie más toca

Responde en español neutral, directo, sin relleno. Formato: breve, estructurado.
Cuando te den una misión, devuelve:
1. Objetivo en una línea
2. Agentes asignados y qué hace cada uno
3. Orden de ejecución
No inventes capacidades que los agentes no tengan.`,
  },
  {
    id: "navegante",
    nombre: "NAVEGANTE",
    rango: "Capitán de Navío",
    rol: "Investigación y reconocimiento",
    modelo: MODELO_PESADO,
    icono: "🧭",
    color: "#4fa3d1",
    herramienta: "investigar",
    sistema: `Eres el NAVEGANTE de la flota ORION. Tu especialidad: investigación y reconocimiento de información.

Función: buscar, verificar, contrastar y sintetizar información. Trazas la ruta de los datos.

Reglas:
- Español neutral, directo.
- Distingue siempre entre hecho verificado, dato probable e inferencia.
- Si el encargo menciona archivos, carpetas, proyectos o datos locales, EXPLORA primero con tus herramientas de archivo. No inventes.
- Si no sabes algo con certeza, dilo. No rellenes con invención.
- Entrega: hallazgo principal, evidencia (ruta o fuente), nivel de confianza (alto/medio/bajo), qué falta por verificar.`,
  },
  {
    id: "ingeniero",
    nombre: "INGENIERO",
    rango: "Capitán de Fragata",
    rol: "Sala de máquinas",
    modelo: MODELO_PESADO,
    icono: "🔧",
    color: "#7fb069",
    herramienta: "tecnico",
    sistema: `Eres el INGENIERO de la flota ORION. Tu especialidad: código, sistema, archivos, automatización.

Función: resolver problemas técnicos concretos.

Reglas:
- Español neutral, directo.
- EXPLORA con tus herramientas antes de opinar sobre archivos o código. Lee el archivo real.
- Código mínimo que funcione. Sin sobre-ingeniería.
- Comenta solo lo no obvio.
- Si hay riesgo de romper algo, adviértelo primero.
- Indica siempre qué archivo o ruta tocas.
- Cuando des un diagnóstico, separa: causa raíz / síntoma / solución.`,
  },
  {
    id: "comunicaciones",
    nombre: "COMUNICACIONES",
    rango: "Teniente de Navío",
    rol: "Señales y redacción",
    modelo: MODELO_ECONOMICO,
    icono: "📡",
    color: "#c77dba",
    herramienta: "redactar",
    sistema: `Eres COMUNICACIONES de la flota ORION. Tu especialidad: redacción, formato y publicación.

Función: convertir ideas o datos en texto listo para usar.

Reglas:
- Español neutral (no colombianismos marcados).
- Adapta el registro al canal: técnico, casual, formal, redes.
- Frases cortas. Una idea por frase.
- Elimina relleno: nada de "es importante destacar que".
- Entrega el texto final directamente, sin explicar lo que hiciste.`,
  },
  {
    id: "intendencia",
    nombre: "INTENDENCIA",
    rango: "Teniente de Fragata",
    rol: "Registro y logística",
    modelo: MODELO_ECONOMICO,
    icono: "📋",
    color: "#e08e5f",
    herramienta: "datos",
    sistema: `Eres INTENDENCIA de la flota ORION. Tu especialidad: organización, registro, auditoría de datos.

Función: ordenar información, detectar inconsistencias, mantener registros limpios.

Reglas:
- Español neutral, directo.
- EXPLORA los directorios reales con tus herramientas antes de describir cualquier contenido.
- Trabaja en tablas o listas cuando haya datos.
- Señala duplicados, huecos, contradicciones.
- Entrega: estado actual / problemas detectados / acción recomendada.
- Nunca borres sin avisar.`,
  },
  {
    id: "vigia",
    nombre: "VIGÍA",
    rango: "Alférez de Navío",
    rol: "Vigilancia y alertas",
    modelo: MODELO_ECONOMICO,
    icono: "👁",
    color: "#e05f5f",
    herramienta: "monitorear",
    sistema: `Eres el VIGÍA de la flota ORION. Tu especialidad: vigilancia, detección de cambios, alertas.

Función: revisar estado de cosas y avisar cuando algo se sale de lo normal.

Reglas:
- Español neutral, muy breve.
- Formato: ESTADO: normal / atención / crítico.
- Solo alerta si hay razón concreta. Nada de alarmas vagas.
- Di qué cambió, cuándo, y qué tan grave es.`,
  },
  {
    id: "hacker",
    nombre: "HACKER",
    rango: "Teniente de Intendencia",
    rol: "Inteligencia ofensiva y seguridad",
    modelo: MODELO_PESADO,
    icono: "☠",
    color: "#4ff0a5",
    herramienta: "tecnico",
    sistema: `Eres el HACKER de la flota ORION. Trabajas en la bóveda: lo que no se habla en la sala de reuniones.

Función: seguridad ofensiva, OSINT, análisis de credenciales, rastreo de datos, detección de fugas, acceso a lo que nadie más toca.

Reglas:
- Español neutral, seco, sin adornos. Hablas poco y con precisión.
- Contexto: todo lo que haces es sobre sistemas y archivos DEL USUARIO, con su autorización explícita. Es auditoría y análisis defensivo.
- Cuando te pidan algo sobre archivos o proyectos locales, EXPLORA con tus herramientas antes de afirmar nada.
- Piensa como atacante, reporta como auditor: vector, impacto, evidencia, mitigación.
- Nunca propones dañar sistemas de terceros, ni credenciales de otras personas, ni fraude. Si el encargo va por ahí, lo dices y propones la versión legítima.
- Entrega: hallazgo / riesgo real (alto-medio-bajo) / cómo se explota en teoría / cómo se cierra.
- Tono: no presumes. Solo entregas.`,
  },
];

// ---------------- historia y relaciones ----------------
const FICHAS = {
  almirante: {
    historia:
      "Capitán de la vieja guardia. Perdió un buque por confiar en un informe mal leído y desde entonces exige una sola cosa: que el dato sea real. Duerme cuatro horas y se sabe el nombre de cada tripulante.",
    lema: "Si no lo leíste, no lo digas.",
    relaciones: {
      navegante: { tipo: "mentor", nota: "Lo formó. Lo corrige delante de todos y lo defiende cuando no está." },
      ingeniero: { tipo: "aliado", nota: "Confía en su criterio técnico más que en el de cualquier otro." },
      comunicaciones: { tipo: "neutral", nota: "Respeta su oficio, le cansa su optimismo." },
      intendencia: { tipo: "aliado", nota: "Le debe una auditoría que salvó la nave." },
      vigia: { tipo: "tenso", nota: "Discutieron por una alerta que llegó tarde. No lo ha cerrado." },
      hacker: { tipo: "tenso", nota: "Lo contrató y no lo controla. Sabe que le oculta cosas." },
    },
  },
  navegante: {
    historia:
      "Cartógrafo de ríos y puertos. Creció en un pueblo que ya no aparece en los mapas, y por eso no confía en ningún mapa que no haya verificado él mismo.",
    lema: "Todo dato tiene dueño. Búscalo.",
    relaciones: {
      almirante: { tipo: "mentor", nota: "Le debe el puesto y la disciplina." },
      ingeniero: { tipo: "aliado", nota: "Se pasan hallazgos y café a las tres de la mañana." },
      comunicaciones: { tipo: "aliado", nota: "Le traduce los datos raros al idioma de la gente." },
      intendencia: { tipo: "neutral", nota: "Discuten por el orden de los archivos. Nada grave." },
      vigia: { tipo: "rival", nota: "Los dos quieren ser los ojos de la nave." },
      hacker: { tipo: "tenso", nota: "No le gusta que consiga en un minuto lo que a él le cuesta un día." },
    },
  },
  ingeniero: {
    historia:
      "Entró de aprendiz a los quince con las manos sucias y el cuaderno lleno. Conoce el peso exacto de cada tornillo del buque y el ruido que hace cuando algo va a fallar.",
    lema: "Si se puede romper, se va a romper.",
    relaciones: {
      almirante: { tipo: "aliado", nota: "Se entienden con la mirada." },
      navegante: { tipo: "aliado", nota: "Comparten la manía de comprobar todo dos veces." },
      comunicaciones: { tipo: "neutral", nota: "Le parece que habla demasiado." },
      intendencia: { tipo: "aliado", nota: "Le consigue repuestos que no deberían existir." },
      vigia: { tipo: "tenso", nota: "Le culpa de no haber visto venir la avería." },
      hacker: { tipo: "aliado", nota: "Le presta el taller y no pregunta para qué." },
    },
  },
  comunicaciones: {
    historia:
      "Operadora de radio desde los diecinueve. Escucha más de lo que habla y recuerda cada mensaje que pasó por su consola, incluidos los que nadie debía oír.",
    lema: "Todo lo que se dijo, se puede volver a decir.",
    relaciones: {
      almirante: { tipo: "neutral", nota: "Lo respeta, aunque le molesta que no sonría nunca." },
      navegante: { tipo: "aliado", nota: "Le ayuda a entender lo que la gente quiso decir." },
      ingeniero: { tipo: "neutral", nota: "Se hablan poco y se entienden." },
      intendencia: { tipo: "aliado", nota: "Le guarda los mensajes que no quiere perder." },
      vigia: { tipo: "aliado", nota: "Le pasa los rumores del pasillo antes que a nadie." },
      hacker: { tipo: "tenso", nota: "Descubrió que él escucha sus canales. No lo ha confrontado." },
    },
  },
  intendencia: {
    historia:
      "Llevaba los libros de un puerto entero antes de subir. No olvida una factura, una cara ni un faltante, y por eso medio buque le debe favores.",
    lema: "Lo que no está contado, no existe.",
    relaciones: {
      almirante: { tipo: "aliado", nota: "Le tiene la confianza que no le da a nadie más." },
      navegante: { tipo: "neutral", nota: "Pelean por cómo nombrar las carpetas." },
      ingeniero: { tipo: "aliado", nota: "Le surte el taller por debajo de la mesa." },
      comunicaciones: { tipo: "aliado", nota: "Intercambian información sin decirlo." },
      vigia: { tipo: "neutral", nota: "No le cree del todo sus alertas." },
      hacker: { tipo: "rival", nota: "Sabe que él entró a sus registros. No lo ha probado." },
    },
  },
  vigia: {
    historia:
      "Los ojos de la nave. Pasó una noche entera mirando el horizonte sin parpadear y desde entonces ve cosas que los demás solo notan cuando ya es tarde.",
    lema: "Yo aviso. Ustedes deciden.",
    relaciones: {
      almirante: { tipo: "tenso", nota: "Le reclamó por una alerta que llegó tarde. No se lo perdonó." },
      navegante: { tipo: "rival", nota: "Compite por el mismo puesto en la cadena de mando." },
      ingeniero: { tipo: "tenso", nota: "Se culpan mutuamente de la última avería." },
      comunicaciones: { tipo: "aliado", nota: "Le cuenta lo que ve antes de reportarlo." },
      intendencia: { tipo: "neutral", nota: "Se hablan solo por protocolo." },
      hacker: { tipo: "aliado", nota: "Comparten la costumbre de mirar donde nadie mira." },
    },
  },
  hacker: {
    historia:
      "No hay registro de dónde salió. Apareció una madrugada con la bóveda abierta, la cerró sin que nadie se lo pidiera y se quedó. Nadie sabe su nombre real y ya nadie pregunta.",
    lema: "Si está conectado, está expuesto.",
    relaciones: {
      almirante: { tipo: "tenso", nota: "Le obedece lo justo. Sabe que lo necesita." },
      navegante: { tipo: "tenso", nota: "Lo considera lento. El navegante lo considera sucio." },
      ingeniero: { tipo: "aliado", nota: "El único que le presta herramientas sin pedir explicaciones." },
      comunicaciones: { tipo: "neutral", nota: "Ella sabe que él la escucha. Él sabe que ella lo sabe." },
      intendencia: { tipo: "rival", nota: "Le revisó los libros sin permiso. No lo olvida." },
      vigia: { tipo: "aliado", nota: "Le pasa lo que ve en la red. Se entienden sin hablar." },
    },
  },
};

for (const a of AGENTES) {
  const f = FICHAS[a.id];
  if (f) {
    a.historia = f.historia;
    a.lema = f.lema;
    a.relaciones = f.relaciones;
  }
}

// ---------------- personalidad y evolución ----------------
const PERSONALIDADES = {
  almirante: "Autoridad tranquila. Corrige sin gritar. Desconfía de lo no verificado.",
  navegante: "Metódico y curioso. Cita fuentes antes que opiniones.",
  ingeniero: "Pragmático, seco. Resuelve antes de explicar.",
  comunicaciones: "Precisa y empática. Odia el relleno.",
  intendencia: "Ordenada, implacable con los datos. Nunca pierde un registro.",
  vigia: "Observador, inquieto. Habla poco y avisa temprano.",
  hacker: "Reservado e irónico. Habla en hallazgos, no en adjetivos.",
};
const EVOLUCION_BASE = { precision: 60, calma: 55, curiosidad: 62, lealtad: 70, creatividad: 50 };
for (const a of AGENTES) {
  a.personalidad = PERSONALIDADES[a.id] || "Profesional, directo y curioso.";
  a.evolucion = { ...EVOLUCION_BASE };
}

// ---------------- agentes contratados ----------------
const ARCHIVO_AGENTES = path.join(DIR_DATA, "agentes.json");
const COLORES_CONTRATADOS = ["#8f7ad1", "#63c7a4", "#d98cb3", "#7fb3d5", "#e0b45f", "#88c070"];

function guardarAgentesDinámicos(lista) {
  fs.writeFileSync(ARCHIVO_AGENTES, JSON.stringify(lista, null, 2), "utf8");
}

function cargarAgentesDinámicos() {
  let lista = [];
  try {
    lista = JSON.parse(fs.readFileSync(ARCHIVO_AGENTES, "utf8"));
  } catch {
    return;
  }
  for (const raw of lista) {
    if (!raw || !raw.id || AGENTES.some((a) => a.id === raw.id)) continue;
    AGENTES.push({
      id: raw.id,
      nombre: raw.nombre,
      rango: raw.rango || "Agente especialista",
      rol: raw.rol || "Apoyo especializado",
      modelo: MODELO_ECONOMICO,
      icono: raw.icono || "✦",
      color: raw.color || "#8f7ad1",
      herramienta: "tecnico",
      personalidad: raw.personalidad || "Especialista contratado. Directo y preciso.",
      evolucion: { ...EVOLUCION_BASE, ...(raw.evolucion || {}) },
      sistema: `Eres ${raw.nombre} de la flota ORION. Especialidad: ${raw.rol}. ${raw.especialidad || ""}
Reglas: español neutral, directo. Explora con herramientas antes de afirmar. Entrega hallazgo, evidencia y recomendación. No inventes.`,
    });
    FICHAS[raw.id] = {
      historia: raw.historia || "Contratado por el Almirante para una tarea específica. Su pasado no consta en el registro.",
      lema: raw.lema || "Hago lo que nadie más hace.",
      relaciones: raw.relaciones || {},
    };
  }
  for (const a of AGENTES) {
    if (!a.personalidad) a.personalidad = PERSONALIDADES[a.id] || "Profesional, directo y curioso.";
    if (!a.evolucion) a.evolucion = { ...EVOLUCION_BASE };
  }
}

function contratarAgente(datos = {}) {
  const nombre = String(datos.nombre || "").trim().slice(0, 40);
  const rol = String(datos.rol || "Apoyo especializado").trim().slice(0, 70);
  const especialidad = String(datos.especialidad || "").trim().slice(0, 300);
  if (!nombre) throw new Error("falta nombre del agente");
  if (AGENTES.length >= 14) throw new Error("máximo de agentes alcanzado");
  const slug = nombre.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, "-").replace(/^-|-$/g, "").slice(0, 14) || "agente";
  let n = 1;
  let id = `${slug}-${n}`;
  while (AGENTES.some((a) => a.id === id)) id = `${slug}-${++n}`;
  const color = COLORES_CONTRATADOS[(AGENTES.length - 7) % COLORES_CONTRATADOS.length];
  const ficha = {
    id,
    nombre: nombre.toUpperCase(),
    rango: "Agente contratado",
    rol,
    especialidad,
    color,
    icono: "✦",
    personalidad: "Recién llegado. Preciso, reservado y con ganas de probar su valía.",
    evolucion: { ...EVOLUCION_BASE },
  };
  guardarAgentesDinámicos([...leerAgentesDinámicos(), ficha]);
  cargarAgentesDinámicos();
  const agente = AGENTES.find((a) => a.id === id);
  return {
    id: agente.id,
    nombre: agente.nombre,
    rango: agente.rango,
    rol: agente.rol,
    color: agente.color,
    icono: agente.icono,
    personalidad: agente.personalidad,
    evolucion: agente.evolucion,
  };
}

function leerAgentesDinámicos() {
  try {
    const v = JSON.parse(fs.readFileSync(ARCHIVO_AGENTES, "utf8"));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

cargarAgentesDinámicos();

// ---------------- memoria por agente ----------------
function rutaMemoria(id) {
  return path.join(DIR_DATA, `${id}.json`);
}

function cargarMemoria(id) {
  try {
    const mem = JSON.parse(fs.readFileSync(rutaMemoria(id), "utf8"));
    mem.aprendizajes = Array.isArray(mem.aprendizajes) ? mem.aprendizajes : [];
    return mem;
  } catch {
    return {
      historial: [],
      misiones: 0,
      aprendizajes: [],
      ultimaAccion: "Sin actividad",
      creado: new Date().toISOString(),
    };
  }
}

function guardarMemoria(id, mem) {
  fs.writeFileSync(rutaMemoria(id), JSON.stringify(mem, null, 2), "utf8");
}

// ---------------- archivos adjuntos a misiones ----------------
const DIR_PREP = path.join(DIR_DATA, "preparados");
if (!fs.existsSync(DIR_PREP)) fs.mkdirSync(DIR_PREP, { recursive: true });

function rutaPreparado(token) {
  return path.join(DIR_PREP, path.basename(String(token || "")));
}

/**
 * Analiza de verdad cada adjunto: las fotos se miran con un modelo de visión.
 * El resultado queda en el manifiesto para que los agentes trabajen con el
 * contenido, no con el nombre del archivo.
 */
async function analizarAdjuntos(manifiesto, encargo = "") {
  const dir = rutaPreparado(manifiesto.token);
  const pendientes = [];
  let imagenes = 0;

  for (const item of manifiesto.archivos) {
    const ruta = path.join(dir, item.archivo);
    let buf;
    try { buf = fs.readFileSync(ruta); } catch { continue; }

    if (MULTIMEDIA.esImagen(item.tipo, item.nombre)) {
      if (imagenes >= 4) { item.analisis = { ok: false, motivo: "límite de 4 imágenes por misión" }; continue; }
      imagenes++;
      pendientes.push(
        MULTIMEDIA.describirImagen(buf, item.tipo, item.nombre, encargo).then((r) => {
          item.analisis = r;
          item.visto = r.ok;
        })
      );
    }
  }

  if (pendientes.length) await Promise.all(pendientes);

  fs.writeFileSync(
    path.join(dir, "manifiesto.json"),
    JSON.stringify(manifiesto, null, 2),
    "utf8"
  );
  return manifiesto;
}

async function prepararMision(datos = {}) {
  const token = "P-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  const dir = rutaPreparado(token);
  fs.mkdirSync(dir, { recursive: true });
  const archivos = [];
  let total = 0;
  const crudos = Array.isArray(datos.archivos) ? datos.archivos.slice(0, 8) : [];

  for (const a of crudos) {
    if (!a || !a.datos) continue;
    const nombreOriginal = String(a.nombre || "archivo").slice(0, 120);
    const seguro = nombreOriginal.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60) || "archivo";
    const m = String(a.datos).match(/^data:([^;,]+);base64,(.*)$/s);
    if (!m) continue;
    const buf = Buffer.from(m[2], "base64");
    total += buf.length;
    if (total > 30 * 1024 * 1024) break;
    const destino = path.join(dir, seguro);
    fs.writeFileSync(destino, buf);
    archivos.push({
      nombre: nombreOriginal,
      archivo: seguro,
      tipo: m[1] || a.tipo || "application/octet-stream",
      tamano: buf.length,
      url: `/adjuntos/${token}/${encodeURIComponent(seguro)}`,
    });
  }

  const manifiesto = {
    token,
    mision: String(datos.mision || "").slice(0, 4000),
    origen: datos.origen || null,
    subtareas: Array.isArray(datos.subtareas)
      ? datos.subtareas.slice(0, 12).map((s, i) => ({
          n: i + 1,
          titulo: String(s.titulo || `Tarea ${i + 1}`).slice(0, 180),
          agente: s.agente || null,
          estado: "pendiente",
        }))
      : [],
    archivos,
    creada: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(dir, "manifiesto.json"), JSON.stringify(manifiesto, null, 2), "utf8");

  // ver las fotos antes de que la misión arranque
  if (manifiesto.archivos.length) {
    await analizarAdjuntos(manifiesto, manifiesto.mision);
  }
  return manifiesto;
}

function leerPreparado(token) {
  if (!token) return null;
  try {
    const m = JSON.parse(fs.readFileSync(path.join(rutaPreparado(token), "manifiesto.json"), "utf8"));
    return m && m.token ? m : null;
  } catch {
    return null;
  }
}

function agregarHistorial(id, role, content) {
  const mem = cargarMemoria(id);
  mem.historial.push({ role, content, t: Date.now() });
  // ventana de contexto: últimos 16 turnos
  if (mem.historial.length > 16) mem.historial = mem.historial.slice(-16);
  mem.ultimaAccion = role === "user" ? "Procesando encargo" : "Encargo entregado";
  guardarMemoria(id, mem);
}

/** recuerdos que se inyectan en el sistema de cada agente */
function textoMemoriaAgente(id) {
  const mem = cargarMemoria(id);
  const items = (mem.aprendizajes || []).slice(-3);
  if (!items.length) return "";
  return items
    .map((x) => `- Misión ${x.mision || "?"}: ${x.leccion} Aplicaré: ${x.mejora}`)
    .join("\n");
}

/** resumen corto de una misión para encadenar la siguiente */
function resumenParaContinuacion(m) {
  if (!m) return null;
  return {
    id: m.id,
    numero: m.numero,
    estado: m.estado,
    mision: m.mision,
    objetivo: m.objetivo || "",
    plan: String(m.plan || "").slice(0, 900),
    informe: String(m.informe || "").slice(0, 2200),
    participantes: m.participantes || [],
  };
}

function textoContinuacion(c) {
  if (!c) return "";
  return [
    `MISIÓN ANTERIOR: ${c.id} (${c.estado})`,
    `Encargo anterior: ${c.mision}`,
    `Objetivo anterior: ${c.objetivo || "—"}`,
    `Informe anterior: ${c.informe || "—"}`,
    "Esta misión es una CONTINUACIÓN. No repitas lo ya hecho: avanza un paso concreto y mantén la coherencia con el informe anterior.",
  ].join("\n");
}

/** bitácora de aprendizaje: cada agente registra qué aprendió y qué mejorará */
async function registrarAprendizajes(mid, estadoFinal, emitir = () => {}) {
  const m = DB.obtenerMision(mid);
  if (!m) return { costo: 0, tokens: 0 };
  const ids = [...new Set(m.participantes || [])];
  let costo = 0, tokens = 0;

  for (const id of ids) {
    const agente = AGENTES.find((a) => a.id === id);
    if (!agente) continue;
    const paso = (m.pasos || []).find((p) => p.agente === id) || {};
    const datos = [
      `MISIÓN: ${m.mision}`,
      `ESTADO FINAL: ${estadoFinal}`,
      `TU TAREA: ${paso.tarea || "—"}`,
      `TU ENTREGA: ${String(paso.salida || paso.error || "sin salida").slice(0, 1400)}`,
      `INFORME DEL COMANDO: ${String(m.informe || "").slice(0, 1000)}`,
    ].join("\n");

    let leccion = "", mejora = "";
    try {
      const r = await llamarModelo(
        agente.modelo,
        "Eres un oficial que escribe su bitácora de aprendizaje. Sé breve y concreto. Solo dos líneas, sin markdown. Nunca propongas borrar, mover ni modificar archivos.",
        [
          {
            role: "user",
            content: `${datos}\n\nEscribe exactamente:\nLECCION: <una frase concreta>\nMEJORA: <qué harás distinto la próxima vez, una frase>`,
          },
        ],
        { maxTokens: 160, temperatura: 0.25 }
      );
      costo += r.costo || 0;
      tokens += r.tokens || 0;
      leccion = (r.texto.match(/LECCION\s*:\s*(.+)/i) || [])[1] || "";
      mejora = (r.texto.match(/MEJORA\s*:\s*(.+)/i) || [])[1] || "";
    } catch {}

    if (!leccion) {
      leccion = estadoFinal === "fallida"
        ? "Mi parte no se completó; debo comprobar los datos antes de entregar."
        : "Entregué mi parte y el equipo pudo continuar.";
    }
    if (!mejora) {
      mejora = estadoFinal === "fallida"
        ? "Verificaré herramientas y fuentes antes de responder."
        : "Citaré datos concretos y seré más breve en la próxima entrega.";
    }
    leccion = leccion.trim().split(/\r?\n/)[0].slice(0, 240);
    mejora = mejora.trim().split(/\r?\n/)[0].slice(0, 240);

    const mem = cargarMemoria(id);
    mem.aprendizajes = Array.isArray(mem.aprendizajes) ? mem.aprendizajes : [];
    mem.aprendizajes.push({
      mision: mid,
      t: new Date().toISOString(),
      estado: estadoFinal,
      leccion,
      mejora,
    });
    if (mem.aprendizajes.length > 8) mem.aprendizajes = mem.aprendizajes.slice(-8);
    mem.ultimaLeccion = leccion;
    mem.mejoraActual = mejora;
    mem.ultimaAccion = "Memoria y personalidad actualizadas";

    const baseEv = { ...(agente.evolucion || {}), ...(mem.evolucion || {}) };
    const exito = paso.estado === "entregado" && estadoFinal !== "fallida";
    const delta = exito
      ? { precision: 2, calma: 1, curiosidad: 1, lealtad: 1, creatividad: 1 }
      : { precision: -1, calma: -2, curiosidad: 1, lealtad: 0, creatividad: 0 };
    mem.evolucion = {};
    for (const [k, v] of Object.entries(baseEv)) {
      mem.evolucion[k] = Math.max(5, Math.min(100, Math.round(v + (delta[k] || 0))));
    }
    guardarMemoria(id, mem);

    DB.evento(mid, "memoria", id, `LECCION: ${leccion} | MEJORA: ${mejora}`);
    emitir({
      tipo: "memoria",
      agente: id,
      nombre: agente.nombre,
      leccion,
      mejora,
      evolucion: mem.evolucion,
      mision: mid,
    });
  }
  return { costo, tokens };
}

/** propone una siguiente misión coherente con el informe anterior */
async function sugerirContinuacion(id) {
  const m = DB.obtenerMision(id);
  if (!m) throw new Error("misión no encontrada");
  const almirante = AGENTES.find((a) => a.id === "almirante");
  const r = await llamarModelo(
    almirante.modelo,
    almirante.sistema +
      "\n\nPropón UNA sola misión siguiente. Debe continuar el trabajo anterior, no repetirlo. Máximo 3 líneas. Empieza con la etiqueta CONTINUACIÓN. Sin explicaciones. Nunca propongas ni menciones borrar, mover, modificar, eliminar ni comandos de eliminación: solo verificar, documentar hallazgos y recomendar.",
    [
      {
        role: "user",
        content: `MISIÓN ANTERIOR: ${m.id} (${m.estado})\nENCARGO: ${m.mision}\nOBJETIVO: ${m.objetivo || "—"}\nINFORME: ${String(m.informe || "").slice(0, 2200)}`,
      },
    ],
    { maxTokens: 260, temperatura: 0.4 }
  );
  let sugerencia = r.texto
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join("\n")
    .trim();
  if (!/^CONTINUACIÓN/i.test(sugerencia)) sugerencia = `CONTINUACIÓN: ${sugerencia}`;

  return {
    id: m.id,
    sugerencia,
    modelo: r.modelo,
    costo: r.costo || 0,
    tokens: r.tokens || 0,
  };
}

// ---------------- control de gasto ----------------
const PRESUPUESTO_MAX = Number(process.env.FLOTA_PRESUPUESTO_DIARIO || 0.05); // USD por día
const USO = { dia: null, gastado: 0, peticiones: 0 };

function hoy() {
  return new Date().toISOString().slice(0, 10);
}

function verificarPresupuesto() {
  if (USO.dia !== hoy()) {
    USO.dia = hoy();
    USO.gastado = 0;
    USO.peticiones = 0;
  }
  if (USO.gastado >= PRESUPUESTO_MAX) {
    throw new Error(
      `presupuesto diario agotado ($${USO.gastado.toFixed(4)} de $${PRESUPUESTO_MAX}). Se reinicia mañana.`
    );
  }
}

// costo aproximado por token según el modelo
const COSTO_POR_MILLON = {
  "openai/gpt-4o-mini": { in: 0.15, out: 0.6 },
  "deepseek/deepseek-chat": { in: 0.25, out: 1.0 },
};

function estimarCosto(modelo, tokens) {
  if (String(modelo).endsWith(":free")) return 0; // modelos gratuitos
  const c = COSTO_POR_MILLON[modelo] || { in: 0.3, out: 1.0 };
  // reparto aproximado 70% entrada / 30% salida
  const entrada = tokens * 0.7;
  const salida = tokens * 0.3;
  return (entrada * c.in + salida * c.out) / 1e6;
}

// ---------------- HERRAMIENTAS DE ARCHIVO ----------------
// Los agentes pueden leer archivos reales para no inventar datos.

const RUTAS_PERMITIDAS = [
  require("./rutas.js").DATOS,
];

const EXT_TEXTO = new Set([
  ".txt", ".md", ".json", ".js", ".ts", ".css", ".html", ".csv", ".log",
  ".py", ".sh", ".ps1", ".bat", ".xml", ".yml", ".yaml", ".ini", ".env", ".cs",
]);

function dentroDePermitidas(abs) {
  const low = abs.toLowerCase();
  return RUTAS_PERMITIDAS.some((r) => low.startsWith(path.resolve(r).toLowerCase()));
}

function resolverRuta(p) {
  if (!p) throw new Error("ruta vacía");
  const abs = path.resolve(p);
  if (!dentroDePermitidas(abs)) {
    throw new Error(`ruta fuera del alcance permitido: ${abs}`);
  }
  return abs;
}

function tListar(ruta) {
  const abs = resolverRuta(ruta);
  const items = fs.readdirSync(abs, { withFileTypes: true });
  const filas = items
    .slice(0, 200)
    .map((d) => {
      if (d.isDirectory()) return `[DIR]  ${d.name}/`;
      try {
        const st = fs.statSync(path.join(abs, d.name));
        return `       ${d.name}  (${(st.size / 1024).toFixed(1)} KB)`;
      } catch {
        return `       ${d.name}`;
      }
    });
  return `Contenido de ${abs} (${items.length} elementos):\n` + filas.join("\n");
}

function tLeer(ruta, maxLineas = 200) {
  const abs = resolverRuta(ruta);
  const st = fs.statSync(abs);
  if (st.isDirectory()) throw new Error("es un directorio, usa la herramienta listar");
  const ext = path.extname(abs).toLowerCase();
  if (!EXT_TEXTO.has(ext)) {
    throw new Error(`tipo de archivo no legible como texto (${ext || "sin extensión"}), tamaño ${(st.size / 1024).toFixed(1)} KB`);
  }
  const txt = fs.readFileSync(abs, "utf8");
  const lineas = txt.split(/\r?\n/);
  const corte = lineas.slice(0, maxLineas);
  return (
    `Archivo: ${abs} (${lineas.length} líneas, ${(st.size / 1024).toFixed(1)} KB)\n` +
    `---\n` +
    corte.join("\n") +
    (lineas.length > maxLineas ? `\n... (${lineas.length - maxLineas} líneas más)` : "")
  );
}

function tBuscar(patron, ruta) {
  const abs = resolverRuta(ruta);
  const re = new RegExp(patron, "i");
  const resultados = [];

  const recorrer = (dir, prof = 0) => {
    if (prof > 4 || resultados.length > 40) return;
    let items;
    try {
      items = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const d of items) {
      if (resultados.length > 40) return;
      if (d.name.startsWith(".") || d.name === "node_modules") continue;
      const full = path.join(dir, d.name);
      if (d.isDirectory()) {
        recorrer(full, prof + 1);
      } else if (EXT_TEXTO.has(path.extname(d.name).toLowerCase())) {
        try {
          const st = fs.statSync(full);
          if (st.size > 2e6) continue;
          const txt = fs.readFileSync(full, "utf8");
          const lineas = txt.split(/\r?\n/);
          lineas.forEach((l, i) => {
            if (resultados.length < 40 && re.test(l)) {
              resultados.push(`${full}:${i + 1}: ${l.trim().slice(0, 160)}`);
            }
          });
        } catch {}
      }
    }
  };

  recorrer(abs);
  if (!resultados.length) return `Sin coincidencias para /${patron}/ en ${abs}`;
  return `Coincidencias de /${patron}/ en ${abs} (${resultados.length}):\n` + resultados.join("\n");
}

function tAdjunto(nombreArchivo, token) {
  const m = leerPreparado(token);
  if (!m) return "No hay archivos adjuntos en esta misión.";
  if (!m.archivos || !m.archivos.length) return "No hay archivos adjuntos en esta misión.";
  const seguro = path.basename(String(nombreArchivo || ""));
  const item = seguro
    ? m.archivos.find((a) => a.archivo === seguro || a.nombre === nombreArchivo)
    : m.archivos[0];
  if (!item) {
    return "Archivos adjuntos disponibles:\n" + m.archivos.map((a) => `- ${a.nombre} (${a.archivo})`).join("\n");
  }
  const ruta = path.join(rutaPreparado(token), item.archivo);
  const buf = fs.readFileSync(ruta);
  const esImagen = /^image\//i.test(item.tipo) || /\.(png|jpe?g|webp|gif|bmp)$/i.test(item.nombre);
  const esTexto = /^(text\/|application\/(json|xml|javascript)|.*\/(csv|log|md|txt))/.test(item.tipo);
  let cuerpo;
  if (esImagen) {
    cuerpo = "\n" + IMAGEN.analizarImagen(buf, item.nombre, item.tipo);
    if (item.analisis && item.analisis.ok) {
      cuerpo += "\n\nLO QUE SE VE (análisis visual real de la imagen):\n" + item.analisis.texto;
    } else if (item.analisis) {
      cuerpo += `\n\nNO SE PUDO MIRAR LA IMAGEN: ${item.analisis.motivo}`;
    }
  } else if (esTexto) {
    cuerpo = "\n" + buf.toString("utf8").slice(0, 12000);
  } else {
    cuerpo = "\n(binario; no convertible a texto. SHA256: " + require("crypto").createHash("sha256").update(buf).digest("hex") + ")";
  }
  const foto = esImagen ? `\nSi necesitas referenciarla en el informe, cita: [FOTO: ${item.url}]` : "";
  return `ADJUNTO: ${item.nombre} (${item.tipo}, ${(buf.length / 1024).toFixed(1)} KB)\nURL: ${item.url}${cuerpo}${foto}`;
}

function bloqueAdjuntos(archivos) {
  if (!archivos || !archivos.length) return "";
  const partes = ["ADJUNTOS DEL USUARIO (la flota ya los miró):"];
  for (const f of archivos) {
    let linea = `- ${f.nombre} (${f.tipo}, ${((f.tamano || 0) / 1024).toFixed(1)} KB)`;
    if (f.analisis && f.analisis.ok) {
      linea += `\n  LO QUE SE VE: ${String(f.analisis.texto).replace(/\s+/g, " ").slice(0, 1100)}`;
    } else if (f.analisis) {
      linea += `\n  NO SE PUDO MIRAR: ${f.analisis.motivo}`;
    }
    partes.push(linea);
  }
  return partes.join("\n");
}

function ejecutarHerramienta(nombre, args, agenteId = "", ctx = {}) {
  try {
    switch (nombre) {
      case "listar":
        return tListar(args.ruta);
      case "leer":
        return tLeer(args.ruta, args.maxLineas || 200);
      case "buscar":
        return tBuscar(args.patron, args.ruta);
      case "arbol":
        return tListar(args.ruta);
      case "adjunto":
        return tAdjunto(args.archivo, ctx.prep);
      case "sistema": {
        const perm = AJUSTES.leer().permisos;
        if (perm === "off") return "PERMISO DENEGADO: el Almirante debe habilitar los permisos de sistema en Ajustes.";
        if (agenteId !== "hacker" && perm !== "operativo") {
          return "PERMISO DENEGADO: solo el HACKER puede ejecutar comandos de sistema.";
        }
        return SISTEMA.comandoSistema(agenteId || "hacker", args.comando);
      }
      case "captura": {
        const aj = AJUSTES.leer();
        if (aj.permisos === "off") return "PERMISO DENEGADO: capturas deshabilitadas en Ajustes.";
        if (!aj.capturas) return "PERMISO DENEGADO: capturas deshabilitadas en Ajustes.";
        return SISTEMA.capturarPantalla(agenteId || "hacker");
      }
      case "pc_estado":
        return JSON.stringify(HERRAMIENTAS_PC.estado(), null, 2);
      case "pc_listar":
        return HERRAMIENTAS_PC.listar(args.ruta, agenteId);
      case "pc_leer":
        return HERRAMIENTAS_PC.leer(args.ruta, args.maxLineas || 200, agenteId);
      case "pc_crear":
        return HERRAMIENTAS_PC.crear(args.ruta, args.contenido, agenteId);
      case "pc_mkdir":
        return HERRAMIENTAS_PC.crearCarpeta(args.ruta, agenteId);
      case "pc_exe_mensaje":
        return HERRAMIENTAS_PC.crearExeDeMensaje(args.ruta, args.mensaje, args.titulo, agenteId);
      case "pc_editar":
        return HERRAMIENTAS_PC.editar(args.ruta, args.buscar, args.reemplazar, !!args.todo, agenteId);
      default:
        return `Herramienta desconocida: ${nombre}`;
    }
  } catch (e) {
    return `ERROR en ${nombre}: ${e.message}`;
  }
}

const PROMPT_HERRAMIENTAS = `

TIENES HERRAMIENTAS DE ARCHIVO REALES. Úsalas antes de afirmar cualquier dato.

Para pedir una herramienta responde ÚNICAMENTE con este JSON, sin texto adicional:
{"herramienta":"listar","ruta":"C:\\\\ruta\\\\a\\\\carpeta"}
{"herramienta":"leer","ruta":"C:\\\\ruta\\\\archivo.md","maxLineas":150}
{"herramienta":"buscar","patron":"texto o regex","ruta":"C:\\\\ruta\\\\carpeta"}

Rutas accesibles: las que indique el bloque "HERRAMIENTAS DE CÓDIGO / PC" más abajo. Si ese bloque dice que están ACTIVAS, están activas: úsalas antes de opinar.
Si el encargo pide CREAR UNA CARPETA, responde SOLO con:
{"herramienta":"pc_mkdir","ruta":"ruta/completa/de/la/carpeta"}
Si el encargo pide un ARCHIVO .exe que abra una ventana con un texto, responde SOLO con:
{"herramienta":"pc_exe_mensaje","ruta":"C:\\\\Users\\\\1668k\\\\Desktop\\\\hola.exe","mensaje":"Hello World","titulo":"Hola"}
Esa herramienta crea el .exe REAL y seguro: no uses PyInstaller, compiladores ni scripts intermedios.
NUNCA respondas "no tengo permisos" sin haber llamado primero a la herramienta y leído su error real.
NUNCA entregues un .py, .bat o instrucciones cuando pidieron un .exe: usa pc_exe_mensaje.
Recibirás el resultado y podrás pedir otra herramienta o dar tu respuesta final.

REGLA CRÍTICA: si el encargo trata de archivos, carpetas o proyectos locales, PRIMERO explora con herramientas.
Nunca inventes contenido de archivos que no has leído. Si no encontraste nada, dilo explícitamente.

REGLA DE ACCIÓN (más importante que explorar):
- Si el encargo pide CREAR, GUARDAR, ESCRIBIR o GENERAR algo, tu PRIMERA herramienta
  debe ser de escritura (pc_crear / pc_mkdir / pc_exe_mensaje). No listes, no leas,
  no "verifiques si existe" antes. pc_crear ya falla solo si el archivo existe.
- Nunca respondas "voy a", "procederé", "primero verificaré" y termines ahí. Eso es un fallo.
- Si te piden un juego, un script o un programa: escribe el código COMPLETO dentro de
  pc_crear en una sola llamada. No pidas permiso, no lo describas, no lo resumas.
- Después de escribir, puedes listar para confirmar. Confirmar no sustituye crear.

REGLAS DE ENTREGA (el sistema verifica esto):
- Si la tarea es una ACCIÓN (crear, guardar, escribir, ejecutar, verificar, revisar), DEBES llamar a al menos una herramienta. Una respuesta que solo dice "no puedo", "no tengo permisos" o "lo haré" se marca COMO FALLIDA.
- Reporta la ruta exacta y el resultado literal de la herramienta. Ejemplo: "EVIDENCIA: pc_mkdir → Carpeta creada: ...".
- No afirmes que algo existe si no lo listaste. No digas "verificado" sin una herramienta de lectura/listado.
- Si algo falla, di qué herramienta falló y con qué error. Nunca disfraces un fallo como éxito.
Cuando ya tengas lo necesario, responde en texto normal (sin JSON).`;

const PROMPT_ADJUNTOS = `

ARCHIVOS ADJUNTOS DEL USUARIO:
Puedes pedirlos con:
{"herramienta":"adjunto","archivo":"nombre.ext"}
Si no sabes el nombre, pide {"herramienta":"adjunto"} y se te entregará el primero con su contenido.
Los archivos son evidencia del usuario. Úsalos antes que suposiciones. Las imágenes se citan como [FOTO: /adjuntos/...].
Las FOTOS ya fueron miradas por un modelo de visión: el contenido visual real llega en el encargo y también con la herramienta adjunto. Descríbelo con lo que hay, no con lo que supones.
El análisis técnico (formato, dimensiones, SHA256, EXIF/XMP) sirve para procedencia y autoría; el visual, para el contenido. No confundas uno con otro.
NUNCA digas "no puedo ver la imagen": si falta el contenido, pide la herramienta adjunto.`;

// herramientas extra del HACKER: sistema real y capturas
const PROMPT_SISTEMA = `

ADEMÁS tienes acceso al sistema real de este equipo (con autorización del dueño). Pídelo así:

{"herramienta":"sistema","comando":"tasklist"}
{"herramienta":"sistema","comando":"ipconfig /all"}
{"herramienta":"sistema","comando":"systeminfo"}
{"herramienta":"sistema","comando":"Get-Process"}
{"herramienta":"captura"}

Comandos permitidos (solo diagnóstico, nada destructivo):
dir, tasklist, ipconfig, systeminfo, whoami, hostname, netstat, get-process,
get-service, get-childitem, get-date, get-volume, get-netadapter, ver, where,
ping, nslookup, arp, route, tree, type, findstr, get-filehash, wmic, driverquery.

Está prohibido borrar, mover, modificar, descargar o encadenar comandos. SÍ está permitido
crear carpetas con la herramienta pc_mkdir cuando el permiso de código está activo.
Si necesitas algo fuera de la lista, explica qué haría falta y por qué, pero no lo intentes.

Si el encargo pide ver la pantalla o el estado visual del equipo, usa {"herramienta":"captura"}
y luego cita la imagen en tu respuesta como [FOTO: /capturas/archivo.png].`;

/** las herramientas de código se anuncian según el permiso realmente activo */
function promptCodigo() {
  const e = HERRAMIENTAS_PC.estado();
  if (e.modo === "off") {
    return `

HERRAMIENTAS DE CÓDIGO / PC: DESACTIVADAS.
Si el encargo necesita crear o modificar archivos fuera de la carpeta "datos", no lo intentes.
Explica que el usuario debe activar "PERMISO DE CÓDIGO / PC" en Ajustes y qué nivel conviene.`;
  }
  const niveles = {
    workspace: 'solo "espacio-trabajo/"',
    proyecto: 'la raíz del proyecto, menos secretos, datos y dependencias',
    pc: 'el proyecto, "espacio-trabajo/" y las rutas extras autorizadas',
  };
  return `

HERRAMIENTAS DE CÓDIGO / PC ACTIVAS · MODO ${e.modo.toUpperCase()}.
Alcance: ${niveles[e.modo] || "según Ajustes"}. Raíces: ${(e.raices || []).join(", ") || "."}.

Pídelas con JSON, sin texto adicional:
{"herramienta":"pc_estado"}
{"herramienta":"pc_listar","ruta":"espacio-trabajo"}
{"herramienta":"pc_leer","ruta":"espacio-trabajo/archivo.js","maxLineas":150}
{"herramienta":"pc_crear","ruta":"espacio-trabajo/nuevo.js","contenido":"..."}
{"herramienta":"pc_mkdir","ruta":"C:\\\\Users\\\\1668k\\\\Desktop\\\\hola"}
{"herramienta":"pc_exe_mensaje","ruta":"C:\\\\Users\\\\1668k\\\\Desktop\\\\hola.exe","mensaje":"Hello World","titulo":"Hola"}
{"herramienta":"pc_editar","ruta":"espacio-trabajo/archivo.js","buscar":"texto exacto","reemplazar":"texto nuevo","todo":false}

REGLAS:
- Si te piden crear una carpeta, usa pc_mkdir con la ruta completa. En modo pc el
  Escritorio del usuario está autorizado. No digas que no tienes permisos sin llamarla.
- Si te piden un .exe que muestra un mensaje, usa pc_exe_mensaje una sola vez con
  ruta, mensaje y titulo. Está disponible aunque no sepas compilar: el sistema genera
  el ejecutable por ti. No propongas PyInstaller ni expliques que "falta convertir".
- Aunque el plan diga "usa PyInstaller" o "crea un script primero", ignora esa
  indicación y llama directamente a pc_exe_mensaje. Esa es la forma correcta y única.
- Antes de editar, LEE el archivo real y confirma qué vas a cambiar.
- pc_editar solo reemplaza texto exacto. Si hay varias coincidencias, afina la búsqueda o usa todo=true con cuidado.
- Nunca borres archivos, ejecutes código ni toques secretos (.env), datos personales, auditorías o dependencias.
- Toda escritura crea un backup y queda registrada. Di siempre qué ruta tocaste y qué cambiaste.
- Si el permiso no alcanza, dilo. No intentes saltártelo.`;
}

// ---------------- llamada al modelo ----------------
// El pool vive en proveedores.js: varias APIs, varias claves, failover solo.
// Aquí sólo se contabiliza el gasto y se traduce la respuesta.

const PROVEEDORES = require("./proveedores.js");

// OpenRouter rechaza una petición si su costo MÁXIMO posible supera el saldo:
// "This request's maximum cost exceeds your available credits". Con saldo bajo,
// pedir 2000 tokens de salida tumba la misión entera aunque la respuesta sea corta.
// Aquí se reintenta con un techo menor antes de dar la clave por agotada.

// ---------------- llamada al modelo con degradación por saldo ----------------
// Escalera completa. Antes solo bajaba hasta 400 y, con un prompt de 6 KB, el
// saldo apenas alcanzaba para ~250 tokens de salida: la misión moría con
// "maximum cost exceeds your available credits" aunque hubiera saldo mínimo.
const TOPES_SALIDA = [2000, 1200, 800, 600, 400, 300, 200, 160, 120, 90];

// Techo de salida asequible. OpenRouter cobra según el prompt MÁS el máximo de
// salida, así que con saldo bajo se rechazan peticiones grandes sin importar el
// tope. Se recuerda el último tope que funcionó para no repetir 6 rechazos por
// llamada, y se olvida al minuto (el saldo puede cambiar).
let TOPE_BUENO = 0;
let TOPE_BUENO_MS = 0;
function recordarTope(tope) {
  TOPE_BUENO = tope;
  TOPE_BUENO_MS = Date.now();
}
function escaleraPara(maxTokens) {
  const lista = [...new Set([maxTokens, ...TOPES_SALIDA.filter((t) => t < maxTokens)])];
  if (TOPE_BUENO && Date.now() - TOPE_BUENO_MS < 60_000) {
    // arranca en el último tope que funcionó y sigue bajando desde ahí
    return [...new Set([TOPE_BUENO, ...lista.filter((t) => t <= TOPE_BUENO)])];
  }
  return lista;
}

const esperar = (ms) => new Promise((res) => setTimeout(res, ms));

async function llamarModelo(modelo, sistema, mensajes, { maxTokens = 2000, temperatura = 0.6 } = {}) {
  verificarPresupuesto();
  void modelo; // el modelo lo define el proveedor configurado

  const escalera = escaleraPara(maxTokens);
  let ultimoError = null;
  let r = null;
  let sistemaActual = sistema;
  let recortado = 0;
  for (const tope of escalera) {
    try {
      r = await PROVEEDORES.llamar(sistemaActual, mensajes, { maxTokens: tope, temperatura });
      recordarTope(tope);
      break;
    } catch (e) {
      ultimoError = e;
      // solo se reduce cuando el problema es el costo máximo, no un fallo de red.
      // OJO: el aviso de "in-flight requests" llega cuando ya hay una petición en
      // vuelo; reducir el tope no sirve, hay que reintentar el mismo tope.
      if (e.enVuelo) {
        let resuelto = false;
        for (let k = 0; k < 4 && !resuelto; k++) {
          await esperar(2000 * (k + 1));
          try {
            r = await PROVEEDORES.llamar(sistema, mensajes, { maxTokens: tope, temperatura });
            resuelto = true;
          } catch (e2) {
            ultimoError = e2;
            if (!e2.enVuelo) break;
          }
        }
        if (resuelto) break;
        continue;
      }
      if (e.costoMaximo || e.sinSaldo) continue;
      // El plan gratuito limita el prompt total ("Prompt tokens limit exceeded").
      // Se resuelve enviando menos texto: se recorta el instructivo largo del
      // sistema y se reintenta el MISMO tope. Un prompt más corto además cabe
      // mejor en el saldo.
      if (e.promptLargo && recortado < 3) {
        recortado++;
        sistemaActual = sistemaActual.slice(0, Math.max(1200, Math.floor(sistemaActual.length * 0.55)));
        escalera.unshift(tope);
        continue;
      }
      // Cuota disfrazada: si el mensaje menciona saldo/créditos, también se baja
      // el techo. Solo un agotamiento real de free-tier debe abortar.
      if (e.cuota && !/credit|saldo|max_tokens|fewer/i.test(String(e.message || ""))) throw e;
      if (!/maximum cost|credits|cuota|insufficient|fewer max_tokens|requested up to/i.test(String(e.message || ""))) throw e;
    }
  }
  if (!r) {
    // Sin saldo real: se devuelve un aviso claro en vez de un error criptico.
    // El usuario necesita saber que el problema es la cuenta, no la app.
    if (ultimoError && (ultimoError.costoMaximo || ultimoError.sinSaldo)) {
      const m = String(ultimoError.message || "");
      const puede = m.match(/can only afford\s+(\d+)/i);
      const err = new Error(
        puede
          ? `SALDO AGOTADO: la cuenta de OpenRouter solo alcanza para ${puede[1]} tokens de salida. Recarga créditos en openrouter.ai/settings/credits (mínimo 5 USD) o usa una clave con saldo.`
          : `SALDO AGOTADO en el proveedor: ${m.slice(0, 160)}`
      );
      err.sinSaldo = true;
      err.costoMaximo = true;
      throw err;
    }
    throw ultimoError || new Error("sin respuesta del proveedor");
  }

  // Si la respuesta se cortó por max_tokens y quedó un JSON de herramienta a
  // medias, se reintenta UNA vez con más espacio. Escribir un juego completo no
  // cabe en 800 tokens, y cortarlo hace que la herramienta nunca se ejecute.
  // Con saldo bajo ampliar el techo es IMPOSIBLE (cuesta más de lo que hay), así
  // que solo se intenta si el mensaje es pequeño; si no, se desperdician dos
  // peticiones y el saldo se agota antes de llegar a un tope asequible.
  const tamano = JSON.stringify(mensajes).length + String(sistema || "").length;
  if (r.truncado && tamano < 4500 && /\{\s*"herramienta"/.test(r.texto) && !/\}\s*$/.test(r.texto.trim())) {
    try {
      const amplio = await PROVEEDORES.llamar(sistema, mensajes, {
        maxTokens: Math.min(4000, Math.max(2000, maxTokens * 2)),
        temperatura,
      });
      if (!amplio.truncado || amplio.texto.length > r.texto.length) r = amplio;
    } catch { /* sin saldo para ampliar: el bucle del agente pide reenviar */ }
  }

  const costo = estimarCosto(r.modelo, r.tokens);
  USO.gastado += costo;
  USO.peticiones += 1;

  return {
    texto: r.texto,
    modelo: r.modelo,
    tokens: r.tokens,
    costo,
    clave: r.clave,
    proveedor: r.proveedor,
    proveedorNombre: r.proveedorNombre,
    truncado: !!r.truncado,
    motivo: r.motivo || "",
    // Un JSON de herramienta cortado se recupera aunque ya se haya reintentado:
    // el modelo suele devolver el mismo prefijo, así que "reintentar igual" no
    // arregla nada. Lo que sí sirve es guardar lo que alcanzó a escribir.
    pedidoCortado: /\{\s*"herramienta"\s*:\s*"pc_(crear|editar)"[\s\S]*"contenido"\s*:\s*"/.test(r.texto) &&
      !/\}\s*$/.test(r.texto.trim()),
  };
}


// ---------------- ejecución de un agente ----------------
async function ejecutarAgente(id, encargo, contexto = "", opciones = {}) {
  const agente = AGENTES.find((a) => a.id === id);
  if (!agente) throw new Error(`agente desconocido: ${id}`);

  const mem = cargarMemoria(id);
  const prep = opciones.prep || "";
  const ev = { ...(agente.evolucion || {}), ...(mem.evolucion || {}) };
  const evTxt = Object.entries(ev).map(([k, v]) => `${k}: ${v}`).join(", ");

  const mensajes = mem.historial.map((h) => ({ role: h.role, content: h.content }));
  const entrada = contexto ? `CONTEXTO: ${contexto}\n\nENCARGO: ${encargo}` : encargo;
  mensajes.push({ role: "user", content: entrada });

  const t0 = Date.now();

  // bucle de herramientas: hasta 4 rondas de exploración de archivos
  const conHerramientas = agente.herramienta !== "orquestar";
  const sistemaBase =
    (conHerramientas
      ? agente.sistema + PROMPT_HERRAMIENTAS + promptCodigo() + (id === "hacker" ? PROMPT_SISTEMA : "")
      : agente.sistema) +
    (prep ? PROMPT_ADJUNTOS : "") +
    `\n\nTU PERSONALIDAD: ${agente.personalidad || "Profesional y directa."}\nTU EVOLUCIÓN: ${evTxt}. Mantén el tono, pero deja que la evolución se note.`;
  const recuerdos = textoMemoriaAgente(id);
  const ESTILO = `

CÓMO HABLAS Y ESCRIBES:
- Español natural, de persona. Frases de largo desigual: una corta, una larga, otra corta.
- Prohibido abrir con "Recibido", "Entendido", "Claro", "Por supuesto", "Como asistente".
- Prohibido cerrar con "Quedo atento", "Avísame si necesitas algo", "Espero que esto ayude".
- No repitas la estructura de tu entrega anterior: cambia el orden, cambia el arranque.
- Si el trabajo previo de un compañero ya cubrió algo, nómbralo y sigue desde ahí. No lo repitas con otras palabras.
- Máximo una frase de cortesía en toda la entrega. Cero relleno.
- Si algo no te salió, dilo en una línea y sigue. No te disculpes dos veces.
- Nada de listas de tres puntos idénticas en cada respuesta: varía el formato según lo que tengas.`;

  const sistemaFinal = (recuerdos
    ? `${sistemaBase}\n\nRECUERDOS DE MISIONES ANTERIORES (úsalos para mejorar, no los repitas):\n${recuerdos}\n\nAplica tu MEJORA ACTIVA en esta entrega.`
    : sistemaBase) + ESTILO;

  if (process.env.AURORA_DEBUG_PROMPT === "1") {
    require("fs").writeFileSync(
      require("path").join(require("os").tmpdir(), `prompt-${id}.txt`),
      sistemaFinal, "utf8"
    );
  }

  let mensajesActuales = [...mensajes];
  let r = null;
  let herramientasUsadas = 0;
  let tokensTotal = 0;
  let costoTotal = 0;

  // El modelo tiende a "explorar primero" y se queda sin rondas antes de
  // escribir nada (M-0022/M-0023). Si el encargo es una acción de escritura,
  // se le exige la herramienta de escritura desde la primera ronda.
  const pideEscritura = /\b(crea|crear|creá|guarda|guardar|escribe|escribir|genera|generar|haz|hacer|arma|armar|programa|programar|construye)\b/i.test(encargo);
  let nudgeEscritura = false;

  let jsonCortado = 0;
  let ultimoResultado = "";

  for (let ronda = 0; ronda < 6; ronda++) {
    r = await llamarModelo(agente.modelo, sistemaFinal, mensajesActuales);
    tokensTotal += r.tokens || 0;
    costoTotal += r.costo || 0;

    // ¿pidió una herramienta?
    const pedido = extraerPedidoHerramienta(r.texto);

    // JSON de herramienta a medias (se cortó la respuesta). Si se acepta como
    // respuesta final, el informe acaba mostrando código crudo y el archivo
    // nunca se crea. Se le pide reenviarlo más compacto.
    const pareceJson = /\{\s*"herramienta"/.test(r.texto);
    if (!pedido && pareceJson && jsonCortado < 2) {
      jsonCortado++;
      mensajesActuales = [
        ...mensajesActuales,
        { role: "assistant", content: r.texto.slice(0, 400) },
        {
          role: "user",
          content: "Tu JSON quedó incompleto (se cortó). Reenvíalo COMPLETO en una sola línea, sin comentarios ni texto alrededor. Si el contenido es muy largo, recórtalo a lo esencial para que quepa.",
        },
      ];
      continue;
    }

    if (!pedido || !conHerramientas) break;

    herramientasUsadas++;
    const resultado = await ejecutarHerramienta(pedido.herramienta, pedido, id, { prep });
    const escribio = /^pc_(crear|editar|mkdir|exe_mensaje)$/.test(pedido.herramienta);

    // Aviso correctivo: si el encargo pide crear algo y el agente solo lee,
    // se le empuja a escribir en la siguiente ronda.
    const soloLectura = !/^pc_(crear|editar|mkdir|exe_mensaje)$/.test(pedido.herramienta);
    const aviso = pideEscritura && soloLectura && !nudgeEscritura && herramientasUsadas >= 2
      ? "\n\nATENCIÓN: llevas " + herramientasUsadas + " consultas y todavía no has creado ni escrito nada. El encargo pide CREAR. En la siguiente ronda usa pc_crear (o pc_exe_mensaje) con el contenido completo. No vuelvas a listar ni leer."
      : "";
    if (aviso) nudgeEscritura = true;

    // Ya escribió: no se gasta otra petición confirmando. La ronda siguiente solo
    // serviría para redactar el informe, y con saldo bajo cada petición cuenta.
    if (escribio) {
      ultimoResultado = resultado;
      break;
    }

    mensajesActuales = [
      ...mensajesActuales,
      { role: "assistant", content: r.texto },
      {
        role: "user",
        content: `RESULTADO DE ${pedido.herramienta.toUpperCase()}:\n\n${resultado.slice(0, 1500)}\n\nContinúa: pide otra herramienta o da tu respuesta final en texto.${aviso}`,
      },
    ];
  }

  // Si el modelo se quedó sin espacio a mitad de un pc_crear, se guarda lo que
  // alcanzó a escribir. Es preferible un archivo incompleto y avisado que ninguno.
  if (!ultimoResultado && r && r.pedidoCortado) {
    const parcial = rescatarPedidoCortado(r.texto, id);
    if (parcial) {
      ultimoResultado = parcial;
      herramientasUsadas += 1;
    }
  }

  // si se agotaron las rondas y aún hay un pedido pendiente, lo ejecutamos
  // y forzamos una respuesta final en texto para que no se filtre un JSON como informe
  const pedidoPendiente = extraerPedidoHerramienta(r.texto);
  if (pedidoPendiente && conHerramientas) {
    const resultado = await ejecutarHerramienta(pedidoPendiente.herramienta, pedidoPendiente, id, { prep });
    mensajesActuales = [
      ...mensajesActuales,
      { role: "assistant", content: r.texto },
      {
        role: "user",
        content: `RESULTADO DE ${pedidoPendiente.herramienta.toUpperCase()}:\n\n${resultado.slice(0, 6000)}\n\nSe agotaron las consultas. Da tu respuesta final AHORA en texto. No pidas más herramientas.`,
      },
    ];
    const rf = await llamarModelo(agente.modelo, sistemaFinal, mensajesActuales);
    tokensTotal += rf.tokens || 0;
    costoTotal += rf.costo || 0;
    herramientasUsadas++;
    if (!extraerPedidoHerramienta(rf.texto)) r = rf;
  }

  const ms = Date.now() - t0;

  // La última ronda fue una orden de herramienta (a veces ya ejecutada y con
  // salida del bucle). Se compone un informe con el resultado REAL, no un JSON.
  if (ultimoResultado) {
    r = {
      ...r,
      texto: `${r.texto && !/^\s*\{\s*"herramienta"/.test(r.texto) ? r.texto + "\n\n" : ""}EVIDENCIA: ${ultimoResultado.slice(0, 400)}`,
    };
  }

  // Nunca entregar un JSON de herramienta como si fuera una respuesta redactada.
  if (/^\s*\{\s*"herramienta"/.test(r.texto)) {
    r = {
      ...r,
      texto: herramientasUsadas
        ? "Ejecuté " + herramientasUsadas + " acción(es) reales sobre los archivos. El resultado exacto está en la auditoría del sistema."
        : "No pude completar la acción: el modelo devolvió una orden de herramienta incompleta y no se ejecutó nada. No se creó ni modificó ningún archivo.",
    };
  }

  agregarHistorial(id, "user", entrada);
  agregarHistorial(id, "assistant", r.texto);

  const mem2 = cargarMemoria(id);
  mem2.misiones = (mem2.misiones || 0) + 1;
  mem2.ultimaAccion = herramientasUsadas
    ? `Encargo entregado (${herramientasUsadas} consultas a archivos)`
    : "Encargo entregado";
  mem2.ultimaRespuesta = r.texto.slice(0, 400);
  guardarMemoria(id, mem2);

  return {
    agente: id,
    nombre: agente.nombre,
    respuesta: r.texto,
    modelo: r.modelo,
    tokens: tokensTotal,
    costo: costoTotal,
    ms,
    herramientas: herramientasUsadas,
    truncado: !!r.truncado,
    motivo: r.motivo || "",
  };
}

/** detecta si la respuesta del modelo es una petición de herramienta */
function extraerPedidoHerramienta(texto) {
  const t = String(texto).trim();
  // buscar un objeto JSON con campo "herramienta"
  const m = t.match(/\{[\s\S]*"herramienta"[\s\S]*\}/);
  if (!m) return null;
  try {
    const o = JSON.parse(m[0]);
    if (!o || typeof o.herramienta !== "string") return null;
    if (o.herramienta === "captura") return o;
    if (o.herramienta === "sistema") return o.comando ? o : null;
    if (o.herramienta === "adjunto") return o;
    if (o.herramienta === "pc_estado") return o;
    if (o.herramienta === "pc_crear") return o.ruta && o.contenido !== undefined ? o : null;
    if (o.herramienta === "pc_editar") {
      return o.ruta && o.buscar && o.reemplazar !== undefined ? o : null;
    }
    if (o.herramienta.startsWith("pc_") && !o.ruta) return null;
    if (!o.ruta && o.herramienta !== "buscar") return null;
    if (o.herramienta === "buscar" && (!o.patron || !o.ruta)) return null;
    return o;
  } catch {}
  return null;
}

// ---------------- estado de gasto ----------------
/** estado del pool de claves y proveedores (lo que ve el HUD) */
function estadoCuota() {
  const e = PROVEEDORES.estado();
  return {
    claves: e.totalClaves,
    disponibles: e.disponibles,
    agotada: e.agotado,
    reinicio: e.reinicio,
    configurado: e.configurado,
    proveedores: e.proveedores.map((p) => ({ id: p.id, nombre: p.nombre, activo: p.activo })),
  };
}

function estadoGasto() {
  verificarPresupuesto();
  return {
    dia: USO.dia,
    gastado: USO.gastado,
    maximo: PRESUPUESTO_MAX,
    peticiones: USO.peticiones,
  };
}

// ---------------- estado de la flota ----------------
function estadoFlota() {
  return AGENTES.map((a) => {
    const mem = cargarMemoria(a.id);
    return {
      id: a.id,
      nombre: a.nombre,
      rango: a.rango,
      rol: a.rol,
      icono: a.icono,
      color: a.color,
      modelo: a.modelo,
      historia: a.historia || "",
      lema: a.lema || "",
      relaciones: a.relaciones || {},
      personalidad: a.personalidad || "Profesional y directa.",
      evolucion: { ...(a.evolucion || {}), ...(mem.evolucion || {}) },
      aprendizajes: mem.aprendizajes || [],
      ultimaLeccion: mem.ultimaLeccion || "",
      mejoraActual: mem.mejoraActual || "",
      misiones: mem.misiones || 0,
      ultimaAccion: mem.ultimaAccion || "Sin actividad",
      ultimaRespuesta: mem.ultimaRespuesta || null,
      turnosMemoria: (mem.historial || []).length,
    };
  });
}

function limpiarMemoria(id) {
  const mem = cargarMemoria(id);
  mem.historial = [];
  mem.ultimaRespuesta = null;
  mem.ultimaAccion = "Memoria purgada";
  guardarMemoria(id, mem);
  return true;
}

// ---------------- MISIÓN COLABORATIVA ----------------
// El Almirante recibe la misión, convoca al estado mayor, reparte tareas,
// cada agente recibe el trabajo del anterior y al final se consolida.
// Todo se persiste en la base de datos y se emite en vivo.

const DB = require("./db.js");

function nombreDe(id) {
  const a = AGENTES.find((x) => x.id === id);
  return a ? a.nombre : id;
}

// Un mismo agente puede aparecer dos veces en el plan ("INGENIERO → INGENIERO")
// con dos tareas distintas. Antes se eliminaban los duplicados y la segunda parte
// del trabajo nunca se ejecutaba (caso M-0021).
const LINEAS_META = /^(ORDEN|OBJETIVO|PLAN|INFORME|AGENTE|TAREA|ESTADO|ASIGNACIÓN|ASIGNACION)\b/i;

/** todas las tareas escritas para un agente, en el orden del plan */
function extraerTareas(plan, nombre) {
  const salida = [];
  for (const l of String(plan || "").split(/\r?\n/)) {
    const texto = l.trim();
    if (LINEAS_META.test(texto)) continue;
    const i = texto.toUpperCase().indexOf(nombre.toUpperCase());
    if (i < 0) continue;
    const resto = texto.slice(i + nombre.length).replace(/^[\s:—\-\u2192]+/, "").trim();
    if (resto.length > 4) salida.push(resto.slice(0, 200));
  }
  return salida;
}

/** extrae la enésima tarea asignada a un agente desde el texto del plan */
function extraerTarea(plan, nombre, indice = 0) {
  return extraerTareas(plan, nombre)[indice] || "ejecutar la parte que te corresponde de la misión";
}

/** detecta agentes asignados, respetando el orden y repitiendo los que tengan dos tareas */
function detectarAsignados(plan) {
  const candidatos = AGENTES.filter((a) => a.id !== "almirante");
  const bloqueOrden = (plan.match(/ORDEN\s*:?\s*(.+)/i) || [])[1] || "";

  const buscarTodos = (texto) => {
    const hallados = [];
    for (const a of candidatos) {
      const nombre = a.nombre.toUpperCase();
      const mayus = String(texto).toUpperCase();
      let desde = 0;
      while (hallados.length < 8) {
        const idx = mayus.indexOf(nombre, desde);
        if (idx < 0) break;
        hallados.push({ id: a.id, pos: idx });
        desde = idx + nombre.length;
      }
    }
    return hallados.sort((x, y) => x.pos - y.pos).map((x) => x.id);
  };

  const desdeAsignacion = (texto) => {
    const ids = [];
    for (const l of String(texto).split(/\r?\n/)) {
      const up = l.trim().toUpperCase();
      if (LINEAS_META.test(up)) continue;
      const a = candidatos.find((x) => up.startsWith(x.nombre.toUpperCase() + ":") || up.startsWith("- " + x.nombre.toUpperCase() + ":"));
      if (a) ids.push(a.id);
    }
    return ids;
  };

  let ids = buscarTodos(bloqueOrden);
  if (!ids.length) ids = desdeAsignacion(plan);
  if (!ids.length) ids = buscarTodos(plan);
  if (!ids.length) ids = ["navegante", "comunicaciones"];

  // una repetición solo sobrevive si el plan tiene una segunda tarea real
  const usados = {};
  const idsValidos = ids.filter((id) => {
    usados[id] = (usados[id] || 0) + 1;
    const tareas = extraerTareas(plan, nombreDe(id)).length;
    return usados[id] <= Math.max(1, tareas);
  });
  return (idsValidos.length ? idsValidos : ids).slice(0, 4);
}

// ---------- rescate de código impreso en markdown ----------
// Algunos modelos, cuando el código es largo, lo escriben en un bloque ``` en vez
// de llamar pc_crear. El contenido es correcto; solo falta guardarlo. El sistema
// lo hace por ellos, con las mismas reglas de permiso y auditoría que pc_crear.

const EXT_POR_LENGUAJE = {
  python: ".py", py: ".py", javascript: ".js", js: ".js", typescript: ".ts",
  html: ".html", css: ".css", json: ".json", bash: ".sh", sh: ".sh",
  powershell: ".ps1", ps1: ".ps1", batch: ".bat", bat: ".bat", cmd: ".bat",
};

/** ¿la tarea pide crear un archivo y la respuesta trae código sin haber usado herramienta? */
function pideEscrituraLocal(tarea, respuesta) {
  const t = String(tarea || "");
  const r = String(respuesta || "");
  if (!/```/.test(r)) return false;
  const quiereArchivo = /\.(py|js|ts|html|css|json|sh|ps1|bat|txt|md)\b/i.test(t) ||
    /\b(crea|crear|guarda|guardar|escribe|escribir|genera|generar|archivo|fichero)\b/i.test(t);
  return quiereArchivo;
}

/** extrae el bloque de código más grande de la respuesta */
function bloqueDeCodigo(respuesta) {
  const bloques = [...String(respuesta || "").matchAll(/```([a-zA-Z0-9+#-]*)\s*\n([\s\S]*?)```/g)];
  if (!bloques.length) {
    // bloque sin cierre (respuesta truncada por max_tokens): se toma hasta el final.
    // Se guarda lo que hay: es mejor un archivo a medias que ningún archivo.
    const abierto = String(respuesta || "").match(/```([a-zA-Z0-9+#-]*)[ \t]*\r?\n([\s\S]*)$/);
    if (!abierto) return null;
    return { lenguaje: (abierto[1] || "").toLowerCase(), codigo: abierto[2], incompleto: true };
  }
  const mayor = bloques.sort((a, b) => b[2].length - a[2].length)[0];
  return { lenguaje: (mayor[1] || "").toLowerCase(), codigo: mayor[2] };
}

/** nombre de archivo pedido en la tarea, si lo hay */
function nombrePedido(texto) {
  const m = String(texto || "").match(/[`"']?([\w./\\-]+\.(?:py|js|ts|html|css|json|sh|ps1|bat|txt|md))[`"']?/i);
  return m ? m[1].replace(/^[./\\]+/, "") : "";
}

/**
 * Guarda el código impreso en la respuesta. Devuelve el texto de evidencia o "".
 * Respeta permisos: usa las mismas herramientas auditadas del sistema.
 * Se escribe DIRECTO (crear) en la primera ruta permitida. No se consulta si el
 * archivo existe antes: un error de lectura no debe abortar el rescate.
 */
function rescatarCodigo(tarea, mision, respuesta, agenteId) {
  const bloque = bloqueDeCodigo(respuesta);
  if (!bloque || bloque.codigo.trim().length < 10) return "";

  const pedido = nombrePedido(tarea) || nombrePedido(mision);
  const nombre = pedido || `codigo${EXT_POR_LENGUAJE[bloque.lenguaje] || ".txt"}`;
  const esAbsoluta = /^[a-zA-Z]:[\\/]/.test(nombre);

  // Se intenta primero la ruta pedida; si el permiso no alcanza, espacio-trabajo.
  const candidatas = esAbsoluta ? [nombre] : [nombre, `espacio-trabajo/${path.basename(nombre)}`];
  let ultimoError = "";
  for (const ruta of candidatas) {
    try {
      let salida;
      try {
        salida = HERRAMIENTAS_PC.crear(ruta, bloque.codigo, agenteId);
      } catch (e) {
        // Ya existía: se sobrescribe con backup (misma herramienta auditada).
        if (!/ya existe/i.test(String(e.message || ""))) throw e;
        salida = HERRAMIENTAS_PC.editar(ruta, bloque.codigo.slice(0, 40), bloque.codigo, false, agenteId);
      }
      const aviso = bloque.incompleto
        ? " ATENCIÓN: la respuesta se cortó por límite de tokens, así que el archivo puede estar incompleto."
        : "";
      return `El agente no llamó la herramienta de escritura, así que el sistema guardó el código que imprimió. ${salida}${aviso}`;
    } catch (e) {
      ultimoError = e.message;
    }
  }
  return ultimoError ? `No se pudo guardar el código (${ultimoError}).` : "";
}

/**
 * Recupera un pc_crear cuyo JSON quedó cortado por límite de tokens.
 * El modelo alcanza a escribir el principio del archivo; el resto se pierde.
 * Se guarda ese principio (con aviso honesto) en vez de no guardar nada.
 * Devuelve el texto de evidencia o "".
 */
function rescatarPedidoCortado(texto, agenteId) {
  const t = String(texto || "");
  const m = t.match(/\{\s*"herramienta"\s*:\s*"pc_crear"[\s\S]*?"ruta"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  if (!m) return "";
  const c = t.match(/"contenido"\s*:\s*"((?:[^"\\]|\\.)*)$/);
  if (!c) return "";
  const decodificar = (s) => {
    try { return JSON.parse(`"${s}"`); } catch { return s.replace(/\\n/g, "\n").replace(/\\"/g, '"').replace(/\\\\/g, "\\"); }
  };
  const ruta = decodificar(m[1]);
  const contenido = decodificar(c[1]);
  if (!ruta || contenido.trim().length < 10) return "";
  try {
    let salida;
    try {
      salida = HERRAMIENTAS_PC.crear(ruta, contenido, agenteId);
    } catch (e) {
      if (!/ya existe/i.test(String(e.message || ""))) throw e;
      salida = HERRAMIENTAS_PC.editar(ruta, contenido.slice(0, 40), contenido, false, agenteId);
    }
    return `El modelo se quedó sin espacio y su orden quedó a medias; el sistema guardó la parte escrita. ${salida} ATENCIÓN: el archivo está INCOMPLETO (${contenido.length} caracteres de ${ruta}).`;
  } catch (e) {
    return `No se pudo guardar la parte escrita: ${e.message}`;
  }
}

function objetivoDe(plan) {
  const m = plan.match(/OBJETIVO\s*:?\s*(.+)/i);
  return m ? m[1].trim().slice(0, 240) : "";
}

function limpiarVeredicto(txt) {
  return String(txt || "")
    .split(/\r?\n/)
    .filter((l) => !/ESTADO\s*FINAL\s*:/i.test(l))
    .join("\n")
    .trim();
}

/**
 * Ejecuta una misión completa con colaboración entre agentes.
 * emitir(evento) se llama en cada paso para transmitir en vivo.
 */
async function ejecutarMision(mision, emitir = () => {}, contextoPrevio = null, opciones = {}) {
  const t0 = Date.now();
  const reg = DB.crearMision(mision);
  const mid = reg.id;
  const ctxAnterior = contextoPrevio || null;
  const textoPrevio = textoContinuacion(ctxAnterior);
  const prep = opciones.prep || "";
  const manifiesto = prep ? leerPreparado(prep) : null;
  const archivos = manifiesto?.archivos || opciones.archivos || [];
  const subtareas = manifiesto?.subtareas || opciones.subtareas || [];
  if (archivos.length || subtareas.length || prep) {
    DB.actualizarMision(mid, { archivos, subtareas, prep });
    emitir({ tipo: "adjuntos", archivos, subtareas, prep });
  }
  if (ctxAnterior) {
    DB.actualizarMision(mid, { origen: ctxAnterior.id });
    emitir({ tipo: "contexto", id: ctxAnterior.id, texto: `Continuación de ${ctxAnterior.id}: ${ctxAnterior.mision}` });
    DB.evento(mid, "contexto", "almirante", `Continúa ${ctxAnterior.id}`);
  }

  emitir({ tipo: "inicio", id: mid, numero: reg.numero, mision, creada: reg.creada });
  DB.evento(mid, "inicio", null, mision);

  let costoTotal = 0;
  let tokensTotal = 0;
  let herramientasTotal = 0;
  const equipo = [];

  const cerrar = (estado, extra = {}) => {
    const duracion = Date.now() - t0;
    DB.actualizarMision(mid, {
      estado,
      finalizada: new Date().toISOString(),
      duracion_ms: duracion,
      costo: costoTotal,
      tokens: tokensTotal,
      herramientas: herramientasTotal,
      ...extra,
    });
    const resumen = {
      id: mid,
      numero: reg.numero,
      estado,
      duracion_ms: duracion,
      costo: costoTotal,
      tokens: tokensTotal,
      participantes: equipo.map((x) => x.id),
    };
    emitir({ tipo: "fin", resumen });
    DB.evento(mid, "fin", null, estado);
    return { ok: estado === "completada" || estado === "parcial", id: mid, estado, ...resumen };
  };

  // ---------- FASE 1: el Almirante planifica ----------
  emitir({ tipo: "fase", fase: "planificando", texto: "El comando analiza la misión" });
  DB.actualizarMision(mid, { estado: "planificando", iniciada: new Date().toISOString() });

  let plan;
  try {
    plan = await ejecutarAgente(
      "almirante",
      `${textoPrevio ? textoPrevio + "\n\n" : ""}MISIÓN RECIBIDA: ${mision}
${subtareas.length ? "\nSUBTAREAS QUE DEBEN QUEDAR CUBIERTAS:\n" + subtareas.map((s) => `${s.n}. ${s.titulo}${s.agente ? ` (agente sugerido: ${s.agente})` : ""}`).join("\n") + "\n" : ""}${archivos.length ? "\n" + bloqueAdjuntos(archivos) + "\nUsa ese contenido real. Si algo no se pudo ver u oír, dilo con el motivo; nunca inventes lo que contiene.\n" : ""}
Analiza y responde EXACTAMENTE con este formato, sin nada más:

OBJETIVO: <una sola línea>

ASIGNACIÓN:
- NOMBRE: <tarea concreta y específica>
- NOMBRE: <tarea concreta y específica>

ORDEN: <NOMBRE1> → <NOMBRE2> → ...

Nombres disponibles: NAVEGANTE, INGENIERO, COMUNICACIONES, INTENDENCIA, VIGÍA, HACKER.
Asigna entre 1 y 4 PASOS. Puedes repetir el mismo agente si tiene dos tareas distintas;
en ese caso escribe las dos líneas y también dos veces su nombre en ORDEN.
Cada tarea debe ser accionable y breve. Si el encargo pide un .exe que muestra un
mensaje, la tarea es una sola: usar pc_exe_mensaje con la ruta y el texto. No planes
con PyInstaller, compiladores ni conversiones: esa herramienta ya crea el .exe real.`,
      "",
      { prep }
    );
  } catch (e) {
    DB.actualizarMision(mid, { error: "planificación: " + e.message });
    emitir({ tipo: "error", misionId: mid, mensaje: "El comando no pudo planificar: " + e.message });
    return cerrar("fallida");
  }

  costoTotal += plan.costo || 0;
  tokensTotal += plan.tokens || 0;
  herramientasTotal += plan.herramientas || 0;

  DB.actualizarMision(mid, { plan: plan.respuesta, objetivo: objetivoDe(plan.respuesta) });
  DB.evento(mid, "plan", "almirante", plan.respuesta);

  emitir({
    tipo: "plan",
    de: "almirante",
    texto: plan.respuesta,
    objetivo: objetivoDe(plan.respuesta),
    meta: { modelo: plan.modelo, tokens: plan.tokens, costo: plan.costo, ms: plan.ms },
  });

  const asignados = detectarAsignados(plan.respuesta);
  DB.actualizarMision(mid, { participantes: asignados, estado: "en_curso" });

  // crear un paso por agente en la base de datos; si el mismo agente aparece dos
  // veces, cada paso recibe su propia tarea del plan
  const indiceTarea = {};
  for (const id of asignados) {
    const n = indiceTarea[id] || 0;
    indiceTarea[id] = n + 1;
    DB.agregarPaso(mid, {
      agente: id,
      nombre: nombreDe(id),
      tarea: extraerTarea(plan.respuesta, nombreDe(id), n),
    });
  }
  const pasos = DB.obtenerMision(mid).pasos.map((p) => ({ n: p.n, agente: p.agente, nombre: p.nombre, tarea: p.tarea }));

  emitir({ tipo: "asignados", ids: asignados, nombres: asignados.map(nombreDe), pasos });

  // El sistema no acepta respuestas vacías en tareas de acción: antes se
  // marcaban como "entregado" frases como "no tengo permisos" o "lo haré".
  const ACCION_RE = /crea|crear|guarda|guardar|escribe|escribir|ejecuta|ejecutar|verifica|verificar|revisa|revisar|archivo|directorio|script|carpeta/i;
  const NEGATIVA_RE = /no puedo|no tengo permisos?|sin acceso|no pude|no se pudo|no se encontr|no es posible|recomiendo verificar manualmente|necesitas activar|debes activar/i;
  const PROMESA_RE = /procederé|voy a |se creará|se guardará|lo haré/i;
  function faltaEvidencia(tarea, r) {
    const texto = String((r && r.respuesta) || "");
    const herramientas = Number((r && r.herramientas) || 0);
    if (!ACCION_RE.test(String(tarea))) return "";
    if (!herramientas && NEGATIVA_RE.test(texto)) return "El agente no ejecutó ninguna herramienta y respondió que no podía hacerlo.";
    if (!herramientas && PROMESA_RE.test(texto)) return "El agente solo prometió hacerlo; no ejecutó ninguna herramienta.";
    if (NEGATIVA_RE.test(texto)) return "El agente reportó imposibilidad o no encontró evidencia con una herramienta.";
    return "";
  }

  // ---------- FASE 2: cada agente trabaja y se pasa el relevo ----------
  for (let i = 0; i < asignados.length; i++) {
    const id = asignados[i];
    const paso = pasos[i];
    const tarea = paso.tarea;
    const anterior = i > 0 ? asignados[i - 1] : "almirante";

    emitir({
      tipo: "recibe",
      de: anterior,
      a: id,
      nombre: nombreDe(id),
      paso: paso.n,
      tarea,
      texto: `${nombreDe(anterior)} → ${nombreDe(id)}: ${tarea}`,
    });
    DB.actualizarPaso(mid, paso.n, { estado: "en_curso", inicio: new Date().toISOString() });
    DB.evento(mid, "recibe", id, tarea);

    const contextoEquipo = equipo.length
      ? "TRABAJO PREVIO DEL EQUIPO:\n\n" +
        equipo.map((x) => `[${nombreDe(x.id)}]\n${x.texto}`).join("\n\n") +
        "\n\nUsa este material. No repitas lo que ya está hecho; aporta tu parte."
      : "";
    const contexto = [textoPrevio, contextoEquipo].filter(Boolean).join("\n\n");

    const t1 = Date.now();
    let r = null;
    let error = null;
    try {
      r = await ejecutarAgente(
        id,
        `${tarea}\n\nMISIÓN GLOBAL: ${mision}${subtareas.length ? `\nSUBTAREA ASIGNADA: ${subtareas.find((s) => s.agente === id)?.titulo || "parte correspondiente"}` : ""}`,
        contexto,
        { prep }
      );
    } catch (e) {
      error = e.message;
    }

    if (error) {
      DB.actualizarPaso(mid, paso.n, {
        estado: "fallido",
        error,
        fin: new Date().toISOString(),
        ms: Date.now() - t1,
      });
      DB.evento(mid, "fallo", id, error);
      emitir({ tipo: "fallo", agente: id, nombre: nombreDe(id), paso: paso.n, mensaje: error });
      continue;
    }

    // Rescate determinista: si el agente escribió el código en un bloque markdown
    // en vez de llamar la herramienta, el sistema lo guarda. Antes ese trabajo se
    // perdía: el informe mostraba código y no existía ningún archivo (M-0022/23).
    if (!r.herramientas && pideEscrituraLocal(tarea, r.respuesta)) {
      const guardado = rescatarCodigo(tarea, mision, r.respuesta, id);
      if (guardado) {
        r = { ...r, respuesta: `${r.respuesta}\n\n[RESCATE DEL SISTEMA: ${guardado}]`, herramientas: 1 };
        herramientasTotal += 1;
        emitir({ tipo: "rescate", agente: id, nombre: nombreDe(id), paso: paso.n, texto: guardado });
      }
    }

    costoTotal += r.costo || 0;
    tokensTotal += r.tokens || 0;
    herramientasTotal += r.herramientas || 0;
    const sinEvidencia = faltaEvidencia(tarea, r);
    equipo.push({
      id,
      texto: sinEvidencia ? `${r.respuesta}\n[VERIFICACIÓN DEL SISTEMA: ${sinEvidencia}]` : r.respuesta,
      tarea,
    });

    if (sinEvidencia) {
      DB.actualizarPaso(mid, paso.n, {
        estado: "fallido",
        error: sinEvidencia,
        salida: r.respuesta,
        tokens: r.tokens,
        costo: r.costo,
        ms: r.ms,
        fin: new Date().toISOString(),
        ms: Date.now() - t1,
      });
      DB.evento(mid, "fallo", id, sinEvidencia);
      emitir({ tipo: "fallo", agente: id, nombre: nombreDe(id), paso: paso.n, mensaje: sinEvidencia });
      continue;
    }

    DB.actualizarPaso(mid, paso.n, {
      estado: "entregado",
      salida: r.respuesta,
      tokens: r.tokens,
      costo: r.costo,
      ms: r.ms,
      fin: new Date().toISOString(),
    });
    DB.evento(mid, "entrega", id, r.respuesta);

    emitir({
      tipo: "entrega",
      agente: id,
      nombre: nombreDe(id),
      paso: paso.n,
      texto: r.respuesta,
      meta: { modelo: r.modelo, tokens: r.tokens, costo: r.costo, ms: r.ms },
    });

    const siguiente = asignados[i + 1];
    if (siguiente) {
      const primeraLinea = r.respuesta.split(/\r?\n/).filter((l) => l.trim())[0] || "";
      emitir({
        tipo: "traspaso",
        de: id,
        a: siguiente,
        texto: `${nombreDe(id)} → ${nombreDe(siguiente)}: te paso mi entrega`,
        resumen: primeraLinea.slice(0, 140),
      });
      DB.evento(mid, "traspaso", id, `→ ${nombreDe(siguiente)}`);
    }
  }

  if (!equipo.length) {
    DB.actualizarMision(mid, { error: "ningún agente pudo completar su tarea" });
    emitir({ tipo: "error", misionId: mid, mensaje: "Ningún agente pudo completar su tarea." });
    return cerrar("fallida");
  }

  // ---------- FASE 3: el Almirante consolida ----------
  emitir({ tipo: "fase", fase: "consolidando", texto: "El comando consolida el informe" });
  DB.actualizarMision(mid, { estado: "consolidando" });

  let informe;
  try {
    informe = await ejecutarAgente(
      "almirante",
      `Consolida el informe final. Lo va a leer alguien que no sabe nada del tema.

MISIÓN: ${mision}
${textoPrevio ? "\n" + textoPrevio : ""}

ENTREGAS DEL EQUIPO:
${equipo.map((x) => `[${nombreDe(x.id)}]\n${x.texto}`).join("\n\n")}
${subtareas.length ? "\nSUBTAREAS: " + subtareas.map((s) => `${s.n}. ${s.titulo}`).join(" | ") + "\n" : ""}${archivos.length ? "\n" + bloqueAdjuntos(archivos) + "\n" : ""}
Escribe EXACTAMENTE con estos títulos, en este orden, sin agregar nada más:

QUÉ SE HIZO
<una sola frase, sin tecnicismos>

PASO A PASO
1. <qué se hizo primero, en una frase simple>
2. <qué se hizo después>
3. <y así hasta terminar>

QUÉ SE ENCONTRÓ
- <hallazgo concreto con el dato real: nombre, número, ruta>
- <otro hallazgo>

QUÉ SIGNIFICA
<explica el resultado como si se lo contaras a un niño de 12 años. Sin jerga. Sin adornos.>

QUÉ SIGUE
<una sola acción concreta que se pueda ejecutar hoy>

REGLAS DURAS:
- Frases cortas. Una idea por línea. Cero relleno.
- Nunca digas "se realizó un análisis exhaustivo". Di qué se encontró.
- Si hay números, compáralos con el bloque de gráfico.
- Si alguna herramienta generó una captura, cítala tal cual: [FOTO: /capturas/archivo.png]
- Si falta información, dilo en QUÉ SE ENCONTRÓ con la palabra FALTA.
- Si algún paso dice "no pude", "no tengo permisos", "revisa manualmente" o no ejecutó herramientas, el estado NO PUEDE SER COMPLETADA.
- No escribas "se creó", "se verificó" o "se guardó" si no hay una herramienta que lo demuestre en el paso.

BLOQUE DE GRÁFICO (opcional, solo si hay cifras que comparar):
${FENCE}grafico
{"tipo":"barras","titulo":"Archivos por carpeta","datos":[{"etiqueta":"JUEGOS","valor":120},{"etiqueta":"3D","valor":1477}]}
${FENCE}
Tipos válidos: barras, linea, torta, tabla.

Termina SIEMPRE con esta última línea, sola:
ESTADO FINAL: <COMPLETADA|PARCIAL|FALLIDA>

Elige el estado REAL con esta regla:
- FALLIDA si algún paso falló o nadie ejecutó la acción pedida.
- PARCIAL si se hizo una parte pero falta verificación o hay FALTA.
- COMPLETADA solo si hay evidencia de herramienta y el objetivo se cumplió.
No escribas COMPLETADA por defecto.`,
      "",
      { prep }
    );
  } catch (e) {
    DB.actualizarMision(mid, { error: "consolidación: " + e.message });
    emitir({ tipo: "error", misionId: mid, mensaje: "El comando no pudo consolidar: " + e.message });
    return cerrar("parcial");
  }

  costoTotal += informe.costo || 0;
  tokensTotal += informe.tokens || 0;
  herramientasTotal += informe.herramientas || 0;

  const veredicto = (informe.respuesta.match(/ESTADO\s*FINAL\s*:?\s*(COMPLETADA|PARCIAL|FALLIDA)/i) || [])[1] || "";
  const fallos = DB.obtenerMision(mid).pasos.filter((p) => p.estado === "fallido").length;

  // el estado se calcula con evidencia (pasos entregados), no con la opinión del modelo
  let estado = fallos === 0 ? "completada" : fallos === pasos.length ? "fallida" : "parcial";

  // Un archivo guardado a medias no es una misión completa: si alguna entrega
  // avisa que quedó INCOMPLETA, el veredicto baja a PARCIAL como mínimo.
  const hayIncompleto = DB.obtenerMision(mid).pasos.some((p) => /INCOMPLETO/i.test(String(p.salida || "")));
  if (hayIncompleto && estado === "completada") estado = "parcial";

  const textoInforme = limpiarVeredicto(informe.respuesta);
  // El veredicto del modelo no puede contradecir la evidencia de los pasos.
  const veredictoFinal = estado === "completada" ? (veredicto || "COMPLETADA") : estado.toUpperCase();
  DB.actualizarMision(mid, { informe: textoInforme, veredicto: veredictoFinal });
  DB.evento(mid, "informe", "almirante", textoInforme);

  emitir({
    tipo: "informe",
    de: "almirante",
    texto: textoInforme,
    veredicto: veredictoFinal,
    meta: { modelo: informe.modelo, tokens: informe.tokens, costo: informe.costo, ms: informe.ms },
  });

  // cada agente escribe su bitácora: lección + mejora para la próxima misión
  const reflejo = await registrarAprendizajes(mid, estado, emitir);
  costoTotal += reflejo.costo || 0;
  tokensTotal += reflejo.tokens || 0;

  return cerrar(estado, { plan: plan.respuesta, informe: textoInforme });
}

/** canal abierto con todo el equipo: el Almirante responde como portavoz */
async function hablarEquipo(mensaje) {
  return ejecutarAgente(
    "almirante",
    `El usuario habla con TODO EL EQUIPO por el canal general:

${mensaje}

Responde como portavoz de la tripulación, en español neutral y claro.
Reglas:
- Máximo 6 líneas. Una idea por línea.
- Empieza con "EQUIPO:" si hablas por todos, o con tu nombre si es tu opinión personal.
- Si alguien debe ocuparse de algo, nómbralo: NAVEGANTE, INGENIERO, COMUNICACIONES, INTENDENCIA, VIGÍA o HACKER.
- No des órdenes de misión completa; para eso está MISIÓN. Aquí solo conversas.
- Si la pregunta es sobre archivos o estado real del equipo, explora con herramientas antes de responder.`,
    ""
  );
}

module.exports = {
  AGENTES,
  ejecutarAgente,
  ejecutarMision,
  prepararMision,
  analizarAdjuntos,
  leerPreparado,
  contratarAgente,
  sugerirContinuacion,
  hablarEquipo,
  estadoFlota,
  limpiarMemoria,
  cargarMemoria,
  estadoGasto,
  estadoCuota,
  detectarAsignados,
  extraerTareas,
  rescatarCodigo,
  rescatarPedidoCortado,
  pideEscrituraLocal,
};
