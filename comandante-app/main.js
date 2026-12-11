// ===== COMANDANTE ORION — asistente residente =====
// Vive en el dispositivo como una burbuja flotante sobre todo lo demás.
// Se invoca con Ctrl+Alt+O (o clic en la burbuja), recibe la misión y la manda
// a la Base Aurora por SSE, mostrando el avance en vivo.
//
// Se puede activar o desactivar: desactivado, la burbuja desaparece y el atajo
// deja de responder. El estado se guarda en datos/comandante.json.

const { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, shell, nativeImage, screen } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const http = require("http");

delete process.env.ELECTRON_RUN_AS_NODE;

const RAIZ = path.resolve(__dirname, "..");
const PUERTO = Number(process.env.PORT || 4719);
const BASE = `http://127.0.0.1:${PUERTO}`;

// El servidor exige FLOTA_TOKEN en /api. Lo leemos del mismo .env que usa él
// (nunca lo ponemos en el renderer ni en el log).
function leerToken() {
  for (const nombre of [".env", ".env.publico"]) {
    const archivo = path.join(RAIZ, nombre);
    try {
      for (const linea of fs.readFileSync(archivo, "utf8").split(/\r?\n/)) {
        const m = linea.match(/^\s*FLOTA_TOKEN\s*=\s*(.*?)\s*$/i);
        if (m) {
          const v = m[1].trim().replace(/^["']|["']$/g, "");
          if (v) return v;
        }
      }
    } catch {}
  }
  return "";
}
const TOKEN = leerToken();
const DATOS = path.join(RAIZ, "datos");
const ARCHIVO_ESTADO = path.join(DATOS, "comandante.json");
const ATAJO = "Control+Alt+O";
const ORB = 96;
const PANEL_ANCHO = 428;
const PANEL_ALTO = 560;

// OJO: no desactivar la GPU. En Windows las ventanas transparentes (la burbuja)
// se quedan invisibles si Chromium no tiene composición por GPU. El aviso
// "GetGpuDriverOverlayInfo" es inofensivo y se ignora solo.
app.commandLine.appendSwitch("ignore-gpu-blocklist");
app.commandLine.appendSwitch("no-sandbox");

// Traza en %TEMP%\comandante-orion.log: el ejecutable gráfico no tiene consola
// y sin esto no hay forma de saber por qué no abrió.
const LOG = path.join(require("os").tmpdir(), "comandante-orion.log");
function traza(...a) {
  try {
    const linea = a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ");
    fs.appendFileSync(LOG, `${new Date().toISOString()} ${linea}\n`);
  } catch {}
}
process.on("uncaughtException", (e) => traza("uncaught", (e && e.stack) || String(e)));
process.on("unhandledRejection", (e) => traza("unhandled", (e && e.stack) || String(e)));

let ventana = null;
let bandeja = null;
let servidor = null;
let panelAbierto = false;
let activo = true;
let saliendo = false;

// ---------- estado persistente ----------
function leerEstado() {
  try {
    const j = JSON.parse(fs.readFileSync(ARCHIVO_ESTADO, "utf8"));
    if (typeof j.activo === "boolean") activo = j.activo;
  } catch {}
}
function guardarEstado() {
  try {
    fs.mkdirSync(DATOS, { recursive: true });
    fs.writeFileSync(ARCHIVO_ESTADO, JSON.stringify({ activo, actualizado: new Date().toISOString() }, null, 2), "utf8");
  } catch {}
}

// ---------- posición ----------
function esquina() {
  const a = screen.getPrimaryDisplay().workArea;
  const w = panelAbierto ? PANEL_ANCHO : ORB;
  const h = panelAbierto ? PANEL_ALTO : ORB;
  return { x: Math.round(a.x + a.width - w - 24), y: Math.round(a.y + a.height - h - 24), w, h };
}

function ajustarTamano() {
  if (!ventana) return;
  const c = esquina();
  ventana.setBounds({ x: c.x, y: c.y, width: c.w, height: c.h }, false);
  ventana.setAlwaysOnTop(true, "floating");
  if (activo) ventana.showInactive();
}

// ---------- servidor de la base ----------
function servidorVivo() {
  return new Promise((res) => {
    const req = http.get(`${BASE}/api/flota?token=${encodeURIComponent(TOKEN)}`, { timeout: 1200 }, (r) => {
      r.resume();
      res(r.statusCode === 200);
    });
    req.on("error", () => res(false));
    req.on("timeout", () => { req.destroy(); res(false); });
  });
}

async function asegurarServidor() {
  if (await servidorVivo()) return true;
  if (servidor && !servidor.killed) return true;
  const env = { ...process.env };
  delete env.NODE_OPTIONS;
  env.PORT = String(PUERTO);
  env.FLOTA_BIND = "127.0.0.1";
  env.ELECTRON_RUN_AS_NODE = "1";
  try {
    servidor = spawn(process.execPath, [path.join(RAIZ, "servidor.js")], {
      cwd: RAIZ, env, windowsHide: true, stdio: "ignore", detached: true,
    });
    servidor.unref();
  } catch (e) {
    return false;
  }
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 250));
    if (await servidorVivo()) return true;
  }
  return false;
}

// ---------- misión por SSE ----------
function enviarMision(texto) {
  return new Promise((resolve) => {
    const url = `${BASE}/api/mision-stream?token=${encodeURIComponent(TOKEN)}&mision=${encodeURIComponent(texto)}`;
    let cerrado = false;
    const req = http.get(url, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        cerrado = true;
        return resolve({ ok: false, error: `la base respondió ${res.statusCode}` });
      }
      let buffer = "";
      res.setEncoding("utf8");
      res.on("data", (trozo) => {
        buffer += trozo;
        let corte;
        while ((corte = buffer.indexOf("\n\n")) >= 0) {
          const bloque = buffer.slice(0, corte);
          buffer = buffer.slice(corte + 2);
          for (const linea of bloque.split("\n")) {
            if (!linea.startsWith("data:")) continue;
            const crudo = linea.slice(5).trim();
            if (!crudo) continue;
            try {
              const ev = JSON.parse(crudo);
              avisar(ev);
              if (ev.tipo === "cerrado") cerrado = true;
            } catch {}
          }
        }
      });
      res.on("end", () => resolve({ ok: true }));
    });
    req.on("error", (e) => {
      if (!cerrado) resolve({ ok: false, error: e.message });
    });
    req.setTimeout(15 * 60 * 1000, () => { req.destroy(); resolve({ ok: false, error: "tiempo agotado" }); });
  });
}

function avisar(ev) {
  if (ventana && !ventana.isDestroyed()) ventana.webContents.send("cmd:evento", ev);
}

// ---------- ventana ----------
function crearVentana() {
  const c = esquina();
  ventana = new BrowserWindow({
    width: c.w,
    height: c.h,
    x: c.x,
    y: c.y,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    icon: path.join(RAIZ, "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });

  ventana.loadFile(path.join(__dirname, "index.html"));
  ventana.setAlwaysOnTop(true, "floating");
  ventana.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  traza("ventana creada", c, "visible=", ventana.isVisible());
  ventana.on("closed", () => { ventana = null; });
  ventana.on("blur", () => {
    // si se cierra el panel por perder el foco, la burbuja queda sola
    if (panelAbierto) {
      panelAbierto = false;
      ajustarTamano();
      avisar({ tipo: "panel", abierto: false });
    }
  });
}

function mostrar(abrirPanel = false) {
  if (!activo) return;
  if (!ventana) crearVentana();
  panelAbierto = abrirPanel;
  ajustarTamano();
  if (ventana.isVisible()) ventana.showInactive();
  else ventana.show();
  traza("mostrar", "panel=", abrirPanel, "visible=", ventana.isVisible());
  if (abrirPanel) {
    ventana.focus();
    avisar({ tipo: "panel", abierto: true });
  }
}

function ocultar() {
  panelAbierto = false;
  if (ventana) {
    ajustarTamano();
    ventana.hide();
  }
}

// ---------- bandeja ----------
function crearBandeja() {
  let icono = nativeImage.createFromPath(path.join(RAIZ, "build", "icon.png"));
  if (icono.isEmpty()) {
    // burbuja mínima dibujada a mano si falta el icono
    icono = nativeImage.createFromDataURL(
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAQklEQVR42mNgYGD4z0AswKqBiYYGjBqA" +
      "XQMTExMDExMTAxMTEwMTExMDExMTAxMTEwMTExMDExMTAxMTEwMTExMDAwMAHr0H+2y0m6QAAAAASUVORK5CYII="
    );
  }
  bandeja = new Tray(icono);
  bandeja.setToolTip("Comandante ORION");
  refrescarBandeja();
  bandeja.on("click", () => (activo ? mostrar(!panelAbierto) : mostrar(false)));
}

function refrescarBandeja() {
  if (!bandeja) return;
  bandeja.setContextMenu(Menu.buildFromTemplate([
    { label: activo ? "COMANDANTE: ACTIVO" : "COMANDANTE: DESACTIVADO", enabled: false },
    { type: "separator" },
    { label: "Invocar (Ctrl+Alt+O)", enabled: activo, click: () => mostrar(true) },
    { label: "Abrir Base Aurora", click: () => shell.openExternal(BASE) },
    { type: "separator" },
    {
      label: activo ? "Desactivar" : "Activar",
      click: () => cambiarActivo(!activo),
    },
    {
      label: "Arrancar con Windows",
      type: "checkbox",
      checked: arranqueAutomatico(),
      click: (it) => { fijarArranque(it.checked); refrescarBandeja(); },
    },
    { type: "separator" },
    { label: "Salir del Comandante", click: () => { saliendo = true; app.quit(); } },
  ]));
}

// ---------- arranque con Windows ----------
// Se usa la carpeta Inicio (schtasks está bloqueado en este equipo).
function rutaInicio() {
  return path.join(app.getPath("appData"), "Microsoft", "Windows", "Start Menu", "Programs", "Startup");
}
function accesoArranque() {
  return path.join(rutaInicio(), "COMANDANTE-ORION.vbs");
}
function arranqueAutomatico() {
  try { return fs.existsSync(accesoArranque()); } catch { return false; }
}
function fijarArranque(activar) {
  const destino = accesoArranque();
  try {
    if (!activar) {
      if (fs.existsSync(destino)) fs.unlinkSync(destino);
      return true;
    }
    const exe = process.execPath;
    const carpeta = path.join(__dirname);
    const vbs = [
      "' Comandante ORION — arranque con Windows",
      'Set sh = CreateObject("WScript.Shell")',
      `sh.CurrentDirectory = "${RAIZ}"`,
      `sh.Run """${exe}"" ""${carpeta}""", 0, False`,
      "",
    ].join("\r\n");
    fs.mkdirSync(rutaInicio(), { recursive: true });
    fs.writeFileSync(destino, vbs, "utf8");
    return true;
  } catch (e) {
    traza("arranque falló", String(e));
    return false;
  }
}

function cambiarActivo(v) {
  activo = !!v;
  guardarEstado();
  refrescarBandeja();
  if (activo) {
    registrarAtajo();
    mostrar(false);
  } else {
    globalShortcut.unregister(ATAJO);
    ocultar();
  }
  avisar({ tipo: "activo", activo });
}

function registrarAtajo() {
  globalShortcut.unregister(ATAJO);
  const ok = globalShortcut.register(ATAJO, () => {
    if (!activo) return;
    if (!ventana) { mostrar(true); return; }
    if (ventana.isVisible() && panelAbierto) {
      panelAbierto = false;
      ajustarTamano();
      avisar({ tipo: "panel", abierto: false });
    } else {
      mostrar(true);
    }
  });
  return ok;
}

// ---------- IPC ----------
ipcMain.handle("cmd:estado", async () => ({
  activo,
  atajo: ATAJO,
  panelAbierto,
  puerto: PUERTO,
  arranque: arranqueAutomatico(),
  servidor: await servidorVivo(),
}));

ipcMain.handle("cmd:arranque", (_e, v) => {
  const ok = fijarArranque(!!v);
  refrescarBandeja();
  return { ok, arranque: arranqueAutomatico() };
});

ipcMain.handle("cmd:panel", (_e, abierto) => {
  panelAbierto = !!abierto;
  ajustarTamano();
  if (panelAbierto && ventana) ventana.focus();
  return { ok: true };
});

ipcMain.handle("cmd:activar", (_e, v) => {
  cambiarActivo(v);
  return { ok: true, activo };
});

ipcMain.handle("cmd:mision", async (_e, texto) => {
  const limpio = String(texto || "").trim();
  if (!limpio) return { ok: false, error: "misión vacía" };
  if (!(await asegurarServidor())) return { ok: false, error: "la base no arrancó" };
  enviarMision(limpio); // el avance llega por cmd:evento
  return { ok: true };
});

ipcMain.handle("cmd:abrir-base", () => { shell.openExternal(BASE); return { ok: true }; });
ipcMain.handle("cmd:ocultar", () => { ocultar(); return { ok: true }; });
ipcMain.handle("cmd:salir", () => { saliendo = true; app.quit(); return { ok: true }; });

// ---------- arranque ----------
traza("proceso iniciado", process.argv.slice(1).join(" "));

const yaCorre = app.requestSingleInstanceLock();
if (!yaCorre) {
  traza("ya hay otra instancia");
  app.quit();
} else {
  app.on("second-instance", () => mostrar(true));
  app.whenReady().then(() => {
    traza("listo");
    leerEstado();
    crearVentana();
    crearBandeja();
    if (activo) {
      registrarAtajo();
      ventana.show(); // showInactive no basta en Windows con ventanas transparentes
    } else {
      ventana.hide();
    }
    traza("arranque visible=", ventana.isVisible(), "bounds=", ventana.getBounds());
    asegurarServidor();
  }).catch((e) => traza("whenReady falló", String(e)));
}

app.on("window-all-closed", (e) => { if (!saliendo) e.preventDefault?.(); });
app.on("before-quit", () => {
  saliendo = true;
  globalShortcut.unregisterAll();
});
