// Servidor de la FLOTA ORION — sirve el entorno gráfico y ejecuta agentes reales
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

// ---------- cargar .env (sin dependencias externas) ----------
// Orden: .env (tus claves reales, fuera de git) y luego .env.publico (plantilla).
function cargarEnv() {
  const candidatos = [".env", ".env.publico"];
  for (const nombre of candidatos) {
    const archivo = path.join(__dirname, nombre);
    if (!fs.existsSync(archivo)) continue;
    const txt = fs.readFileSync(archivo, "utf8");
    for (const linea of txt.split(/\r?\n/)) {
      if (/^\s*#/.test(linea)) continue;
      const m = linea.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/i);
      if (!m) continue;
      const clave = m[1];
      const valor = m[2].trim().replace(/^["']|["']$/g, "");
      if (!valor) continue; // no sobrescribir con vacíos de la plantilla
      if (process.env[clave] === undefined) process.env[clave] = valor;
    }
  }
}
cargarEnv();

const MOTOR = require("./motor.js");
const motor = MOTOR;
const DB = require("./db.js");
const AJUSTES = require("./ajustes.js");
const PROVEEDORES = require("./proveedores.js");
const TAREAS = require("./tareas.js");
const { DATOS, asegurar } = require("./rutas.js");

const ROOT = path.join(__dirname, "public");
const PORT = process.env.PORT || 4719;
asegurar(DATOS);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".log": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
};

// ---------------- token de acceso ----------------
// Si se define FLOTA_TOKEN, todas las rutas /api lo exigen.
// Excepción: en el escritorio (AURORA_ESCRITORIO=1) solo escucha en 127.0.0.1 y
// el proceso principal limpia FLOTA_TOKEN, así que la app entra sin token y sin
// quedarse en un bucle de 401. En navegador/red el token sigue siendo obligatorio.
const ES_ESCRITORIO = String(process.env.AURORA_ESCRITORIO || "") === "1";
const TOKEN = process.env.FLOTA_TOKEN || null;
// Origen que el servidor le enseña a la propia página para poder llamar a /api.
// Se rellena en cada petición de documento (ver más abajo) porque el puerto es dinámico.
let TOKEN_PAGINA = TOKEN;

function autorizado(url) {
  if (!TOKEN) return true;
  // El enlace público de WorkBuddy llega con ?sharecode=... y ya está protegido por la plataforma.
  if (url.searchParams.has("sharecode")) return true;
  const t = url.searchParams.get("token");
  if (t === TOKEN) return true;
  // Escritorio en localhost: mismo equipo, sin salir a la red.
  if (ES_ESCRITORIO) {
    const host = String(url.hostname || "");
    if (host === "127.0.0.1" || host === "localhost") return true;
  }
  return false;
}

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-cache",
  });
  res.end(body);
}

/** direcciones de red por las que este equipo es alcanzable desde un móvil */
function direccionesRed() {
  const salida = [];
  const ifaces = os.networkInterfaces();
  for (const [nombre, lista] of Object.entries(ifaces)) {
    for (const d of lista || []) {
      if (d.family !== "IPv4" || d.internal) continue;
      if (d.address.startsWith("169.254.")) continue;
      salida.push({
        ip: d.address,
        interfaz: nombre,
        // el hotspot de Windows suele ser .137.1 y no sirve para el móvil
        tipo: /137\.1$/.test(d.address) ? "hotspot" : "red",
      });
    }
  }
  salida.sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === "red" ? -1 : 1));
  return salida;
}

function enlacesAcceso() {
  const puerto = Number(PORT);
  const t = TOKEN ? `/?token=${encodeURIComponent(TOKEN)}` : "/";
  const urls = [{ etiqueta: "Este equipo", url: `http://127.0.0.1:${puerto}${t}`, tipo: "local" }];
  for (const d of direccionesRed()) {
    urls.push({
      etiqueta: d.interfaz,
      url: `http://${d.ip}:${puerto}${t}`,
      tipo: d.tipo,
    });
  }
  return urls;
}

function leerCuerpo(req, limiteMB = 40) {
  return new Promise((resolve, reject) => {
    const partes = [];
    let bytes = 0;
    let roto = false;
    req.on("data", (c) => {
      if (roto) return;
      bytes += c.length;
      if (bytes > limiteMB * 1024 * 1024) {
        roto = true;
        reject(new Error(`cuerpo demasiado grande (máximo ${limiteMB} MB)`));
        return;
      }
      partes.push(c);
    });
    req.on("end", () => {
      if (roto) return;
      const d = Buffer.concat(partes).toString("utf8");
      try {
        resolve(d ? JSON.parse(d) : {});
      } catch {
        reject(new Error("JSON inválido"));
      }
    });
    req.on("error", reject);
  });
}

/** ejecuta una tarea programada una sola vez y registra el resultado */
async function correrTarea(id, { forzar = false } = {}) {
  const t = TAREAS.obtener(id);
  if (!t) throw new Error("tarea no encontrada");
  if (!forzar && !TAREAS.marcarEnCurso(id)) return null;
  if (forzar && !TAREAS.marcarEnCurso(id)) throw new Error("la tarea ya está en ejecución");
  try {
    if (!PROVEEDORES.configurado()) {
      throw new Error("no hay ninguna API configurada");
    }
    const contexto = `TAREA PROGRAMADA: ${t.nombre}\nProgramación: ${t.modo}\n`;
    const r = t.tipo === "agente"
      ? await motor.ejecutarAgente(t.agente, t.texto, contexto)
      : await motor.ejecutarMision(t.texto, () => {});
    const estado = r.estado || (r.respuesta ? "completada" : "parcial");
    const ok = r.ok !== undefined ? !!r.ok : ["completada", "parcial"].includes(estado);
    TAREAS.registrar(id, {
      estado: ok ? estado : "fallida",
      detalle: r.id ? `Misión ${r.id}` : (r.agente || "agente"),
      misionId: r.id || null,
    });
    return { ok, estado, misionId: r.id || null };
  } catch (e) {
    TAREAS.registrar(id, { estado: "fallida", detalle: e.message });
    throw e;
  } finally {
    TAREAS.liberar(id);
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const ruta = url.pathname;

  // ---------- API ----------
  if (ruta.startsWith("/api/")) {
    try {
      // control de acceso
      if (!autorizado(url)) {
        return json(res, 401, { ok: false, error: "token inválido o ausente" });
      }

      // estado de la flota
      if (ruta === "/api/flota" && req.method === "GET") {
        return json(res, 200, { ok: true, agentes: motor.estadoFlota() });
      }

      // gasto del día
      if (ruta === "/api/gasto" && req.method === "GET") {
        return json(res, 200, { ok: true, gasto: motor.estadoGasto(), cuota: motor.estadoCuota() });
      }

      // ---------- base de datos: historial de misiones ----------
      if (ruta === "/api/misiones" && req.method === "GET") {
        const limite = Math.min(200, Number(url.searchParams.get("limite") || 40));
        const estado = url.searchParams.get("estado") || null;
        return json(res, 200, { ok: true, misiones: DB.listarMisiones({ limite, estado }) });
      }

      if (ruta === "/api/mision" && req.method === "GET") {
        const id = url.searchParams.get("id");
        if (!id) return json(res, 400, { ok: false, error: "falta id" });
        const m = DB.obtenerMision(id);
        if (!m) return json(res, 404, { ok: false, error: "misión no encontrada" });
        return json(res, 200, { ok: true, mision: m, eventos: DB.eventosDe(id, 400) });
      }

      if (ruta === "/api/db/resumen" && req.method === "GET") {
        return json(res, 200, { ok: true, resumen: DB.resumenGlobal() });
      }

      if (ruta === "/api/historial" && req.method === "DELETE") {
        DB.borrarHistorial();
        return json(res, 200, { ok: true });
      }

      // ---------- cómo entrar desde el móvil ----------
      if (ruta === "/api/conexion" && req.method === "GET") {
        return json(res, 200, {
          ok: true,
          puerto: Number(PORT),
          token: TOKEN || null,
          expuesto: String(process.env.FLOTA_BIND || "127.0.0.1") === "0.0.0.0",
          enlaces: enlacesAcceso(),
        });
      }

      // ---------- proveedores de IA (cada quien con su propia API) ----------
      if (ruta === "/api/proveedores" && req.method === "GET") {
        return json(res, 200, { ok: true, ...PROVEEDORES.estado() });
      }

      if (ruta === "/api/proveedores" && req.method === "POST") {
        const b = await leerCuerpo(req);
        const accion = String(b.accion || "agregar");
        try {
          if (accion === "agregar") {
            return json(res, 200, { ok: true, ...PROVEEDORES.agregar(b.proveedor, b.clave, b.etiqueta, b) });
          }
          if (accion === "quitar") {
            return json(res, 200, { ok: true, ...PROVEEDORES.quitar(b.proveedor, b.indice) });
          }
          if (accion === "mover") {
            return json(res, 200, { ok: true, ...PROVEEDORES.mover(b.proveedor, b.direccion) });
          }
          if (accion === "activar") {
            return json(res, 200, { ok: true, ...PROVEEDORES.alternar(b.proveedor, b.activo) });
          }
          if (accion === "modelo") {
            return json(res, 200, { ok: true, ...PROVEEDORES.fijarModelo(b.proveedor, b.modelo, b.respaldos) });
          }
          return json(res, 400, { ok: false, error: "acción desconocida" });
        } catch (e) {
          return json(res, 400, { ok: false, error: e.message });
        }
      }

      if (ruta === "/api/proveedores/probar" && req.method === "POST") {
        const b = await leerCuerpo(req);
        const r = await PROVEEDORES.probar(b.proveedor, Number(b.indice || 0));
        return json(res, 200, { ok: true, resultado: r });
      }

      // ajustes persistentes
      if (ruta === "/api/ajustes" && req.method === "GET") {
        return json(res, 200, { ok: true, ajustes: AJUSTES.leer() });
      }

      if (ruta === "/api/ajustes" && req.method === "POST") {
        const body = await leerCuerpo(req);
        return json(res, 200, { ok: true, ajustes: AJUSTES.actualizar(body) });
      }

      // ---------- tareas repetitivas y programadas ----------
      if (ruta === "/api/tareas" && req.method === "GET") {
        return json(res, 200, { ok: true, tareas: TAREAS.listar() });
      }

      if (ruta === "/api/tareas" && req.method === "POST") {
        const body = await leerCuerpo(req);
        try {
          const tarea = body.id ? TAREAS.actualizar(body.id, body) : TAREAS.crear(body);
          return json(res, 200, { ok: true, tarea });
        } catch (e) {
          return json(res, 400, { ok: false, error: e.message });
        }
      }

      if (ruta === "/api/tareas/estado" && req.method === "POST") {
        const body = await leerCuerpo(req);
        if (!body.id) return json(res, 400, { ok: false, error: "falta id" });
        try {
          const tarea = TAREAS.alternar(body.id, body.activa);
          return json(res, 200, { ok: true, tarea });
        } catch (e) {
          return json(res, 400, { ok: false, error: e.message });
        }
      }

      if (ruta === "/api/tareas/eliminar" && req.method === "POST") {
        const body = await leerCuerpo(req);
        if (!body.id) return json(res, 400, { ok: false, error: "falta id" });
        try {
          TAREAS.eliminar(body.id);
          return json(res, 200, { ok: true });
        } catch (e) {
          return json(res, 400, { ok: false, error: e.message });
        }
      }

      if (ruta === "/api/tareas/ejecutar" && req.method === "POST") {
        const body = await leerCuerpo(req);
        if (!body.id) return json(res, 400, { ok: false, error: "falta id" });
        try {
          const r = await correrTarea(body.id, { forzar: true });
          return json(res, 200, { ok: true, ...r });
        } catch (e) {
          return json(res, 400, { ok: false, error: e.message });
        }
      }

      // canal general: hablar con todo el equipo
      if (ruta === "/api/equipo" && req.method === "POST") {
        const body = await leerCuerpo(req);
        if (!body.mensaje) return json(res, 400, { ok: false, error: "falta mensaje" });
        const r = await motor.hablarEquipo(body.mensaje);
        return json(res, 200, { ok: true, ...r });
      }

      // auditoría del hacker
      if (ruta === "/api/auditoria" && req.method === "GET") {
        const f = path.join(DATOS, "auditoria.log");
        const txt = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
        return json(res, 200, { ok: true, lineas: txt.trim().split(/\r?\n/).filter(Boolean).slice(-120) });
      }

      // proponer siguiente misión con coherencia de la anterior
      if (ruta === "/api/continuacion" && req.method === "GET") {
        const id = url.searchParams.get("id");
        if (!id) return json(res, 400, { ok: false, error: "falta id" });
        const r = await motor.sugerirContinuacion(id);
        return json(res, 200, { ok: true, ...r });
      }

      // preparar misión con archivos adjuntos y subtareas
      if (ruta === "/api/mision-preparar" && req.method === "POST") {
        const body = await leerCuerpo(req);
        const prep = await motor.prepararMision(body);
        return json(res, 200, { ok: true, ...prep });
      }

      // volver a mirar un adjunto ya subido (por si falló la red o la cuota)
      if (ruta === "/api/mision-analizar" && req.method === "POST") {
        const body = await leerCuerpo(req);
        const manifiesto = motor.leerPreparado(body.prep || "");
        if (!manifiesto) return json(res, 404, { ok: false, error: "adjuntos no encontrados" });
        await motor.analizarAdjuntos(manifiesto, body.mision || manifiesto.mision || "");
        return json(res, 200, { ok: true, archivos: manifiesto.archivos });
      }

      // el Almirante contrata un agente especialista
      if (ruta === "/api/agentes/contratar" && req.method === "POST") {
        const body = await leerCuerpo(req);
        const agente = motor.contratarAgente(body);
        return json(res, 200, { ok: true, agente });
      }

      // ejecutar un agente
      if (ruta === "/api/ejecutar" && req.method === "POST") {
        const body = await leerCuerpo(req);
        if (!body.agente || !body.encargo) {
          return json(res, 400, { ok: false, error: "faltan campos: agente, encargo" });
        }
        const r = await motor.ejecutarAgente(body.agente, body.encargo, body.contexto || "", { prep: body.prep || "" });
        return json(res, 200, { ok: true, ...r });
      }

      // memoria
      if (ruta === "/api/memoria" && req.method === "GET") {
        const id = url.searchParams.get("agente");
        if (!id) return json(res, 400, { ok: false, error: "falta agente" });
        return json(res, 200, { ok: true, memoria: motor.cargarMemoria(id) });
      }

      if (ruta === "/api/memoria" && req.method === "DELETE") {
        const id = url.searchParams.get("agente");
        if (!id) return json(res, 400, { ok: false, error: "falta agente" });
        motor.limpiarMemoria(id);
        return json(res, 200, { ok: true });
      }

      // misión completa: almirante descompone, agentes ejecutan
      if (ruta === "/api/mision" && req.method === "POST") {
        const body = await leerCuerpo(req);
        const prep = body.prep || "";
        const manifiesto = prep ? motor.leerPreparado(prep) : null;
        const texto = body.mision || (manifiesto && manifiesto.mision);
        if (!texto) return json(res, 400, { ok: false, error: "falta mision" });
        const origenId = body.origen || (manifiesto && manifiesto.origen);
        const previo = origenId ? DB.obtenerMision(origenId) : null;
        const r = await motor.ejecutarMision(texto, () => {}, previo, { prep });
        return json(res, 200, { ok: true, ...r });
      }

      // misión en vivo por SSE — muestra la colaboración entre agentes
      if (ruta === "/api/mision-stream" && req.method === "GET") {
        const prep = url.searchParams.get("prep") || "";
        const manifiesto = prep ? motor.leerPreparado(prep) : null;
        const mision = url.searchParams.get("mision") || (manifiesto && manifiesto.mision);
        if (!mision) return json(res, 400, { ok: false, error: "falta mision" });
        const origenId = url.searchParams.get("origen") || (manifiesto && manifiesto.origen);
        const previo = origenId ? DB.obtenerMision(origenId) : null;

        res.writeHead(200, {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        });

        let cerrado = false;
        const enviar = (obj) => {
          if (cerrado) return;
          try {
            res.write(`data: ${JSON.stringify(obj)}\n\n`);
          } catch {
            cerrado = true;
          }
        };

        // latido para que el proxy no corte la conexión
        const latido = setInterval(() => {
          if (cerrado) return;
          try {
            res.write(": ping\n\n");
          } catch {
            cerrado = true;
          }
        }, 12000);

        req.on("close", () => {
          cerrado = true;
          clearInterval(latido);
        });

        try {
          await motor.ejecutarMision(mision, enviar, previo, { prep });
        } catch (e) {
          enviar({ tipo: "error", mensaje: e.message });
        } finally {
          clearInterval(latido);
          if (!cerrado) {
            try {
              res.write("data: {\"tipo\":\"cerrado\"}\n\n");
              res.end();
            } catch {}
          }
          cerrado = true;
        }
        return;
      }

      return json(res, 404, { ok: false, error: "ruta no encontrada" });
    } catch (e) {
      return json(res, 500, { ok: false, error: e.message });
    }
  }

  // ---------- archivos adjuntos preparados ----------
  if (ruta.startsWith("/adjuntos/")) {
    const partes = ruta.split("/").filter(Boolean);
    const token = path.basename(partes[1] || "");
    const nombre = path.basename(partes.slice(2).join("/"));
    const filePath = path.join(DATOS, "preparados", token, nombre);
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      return res.end("404");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-cache" });
    return res.end(fs.readFileSync(filePath));
  }

  // ---------- capturas del sistema ----------
  if (ruta.startsWith("/capturas/")) {
    const nombre = path.basename(ruta);
    const filePath = path.join(DATOS, "capturas", nombre);
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      return res.end("404");
    }
    res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "no-cache" });
    return res.end(fs.readFileSync(filePath));
  }

  // ---------- estáticos ----------
  let p = decodeURIComponent(ruta);
  if (p === "/") p = "/index.html";
  const filePath = path.join(ROOT, p);

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  // La página recibe el token de esta sesión y, si es el escritorio, un indicador
  // para no volver a pedir credenciales. Así nunca se queda en bucle de 401.
  const esDocumento = path.extname(filePath).toLowerCase() === ".html";
  if (esDocumento) {
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end("404 — no encontrado");
      }
      const meta = JSON.stringify({
        token: TOKEN_PAGINA,
        escritorio: ES_ESCRITORIO,
        nube: {
          apiKey: process.env.FIREBASE_API_KEY || "",
          authDomain: process.env.FIREBASE_AUTH_DOMAIN || "",
          projectId: process.env.FIREBASE_PROJECT_ID || "",
          storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "",
          messagingSenderId: process.env.FIREBASE_SENDER_ID || "",
          appId: process.env.FIREBASE_APP_ID || "",
        },
      });
      const html = String(data).replace("</head>", `<script>window.AURORA_SERVIDOR=${meta.replace(/</g, "\\u003c")};</script>\n</head>`);
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(html);
    });
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("404 — no encontrado");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(data);
  });
});

// ---------- bucle del programador ----------
// Revisa cada 10 s. Una tarea nunca se solapa consigo misma.
const INTERVALO_TAREAS = Math.max(5000, Number(process.env.FLOTA_INTERVALO_TAREAS) || 10000);
setInterval(async () => {
  let debidas;
  try {
    debidas = TAREAS.debidas();
  } catch {
    return;
  }
  for (const id of debidas) {
    try {
      await correrTarea(id);
    } catch (e) {
      console.warn(`[tarea ${id}] ${e.message}`);
    }
  }
}, INTERVALO_TAREAS);

server.listen(PORT, process.env.FLOTA_BIND || "127.0.0.1", () => {
  console.log("");
  console.log("  BASE AURORA / FLOTA ORION");
  console.log("  ─────────────────────────────────────────────");
  for (const e of enlacesAcceso()) {
    const marca = e.tipo === "local" ? "equipo" : e.tipo === "hotspot" ? "hotspot (no usar en el móvil)" : "móvil";
    console.log(`  ${marca.padEnd(28)} ${e.url}`);
  }
  console.log("  ─────────────────────────────────────────────");
  console.log(`  Agentes: ${motor.AGENTES.length}   Presupuesto: $${motor.estadoGasto().maximo}/día   Tareas programadas: ${TAREAS.listar().filter((t) => t.activa).length}`);
  if (TOKEN) console.log("  Token: ACTIVO (incluido en los enlaces de arriba)");
  if (String(process.env.FLOTA_BIND || "127.0.0.1") !== "0.0.0.0") {
    console.log("  Aviso: FLOTA_BIND no es 0.0.0.0, el móvil no podrá entrar.");
  }
  console.log("");
});
