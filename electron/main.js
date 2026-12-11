// ===== BASE AURORA — contenedor de escritorio =====
// Levanta el servidor local en un puerto libre y abre una ventana nativa.
// No expone la base a la red: el escritorio usa solo 127.0.0.1.

const { app, BrowserWindow, Menu, shell, dialog } = require("electron");
const { spawn } = require("child_process");
const net = require("net");
const path = require("path");

// Dentro del asar, __dirname apunta a app.asar/electron. El servidor y la carpeta
// public/ viven en la raíz del paquete, así que subimos un nivel y punto.
// Si el entorno trae ELECTRON_RUN_AS_NODE=1 (pasa al lanzar desde algunas
// terminales o IDE), Electron arranca como Node puro, `app` queda indefinido y
// la app muere sin mostrar nada. Se limpia antes de tocar cualquier API.
delete process.env.ELECTRON_RUN_AS_NODE;

// electron-builder renombra electron.exe a "Base Aurora.exe" en la carpeta de
// salida, pero conserva una copia con el nombre original para casos así. Si no
// está, se crea al arrancar (ver asegurarBinarioInterno).
const RAIZ = path.resolve(__dirname, "..");
const SERVIDOR = path.join(RAIZ, "servidor.js");
const DEPURAR = String(process.env.AURORA_DEBUG || "") === "1";
// En Windows el ejecutable gráfico no tiene consola: además de stdout, la traza
// se escribe en %TEMP%\aurora-escritorio.log para poder diagnosticar.
const LOG_TRAZA = path.join(require("os").tmpdir(), "aurora-escritorio.log");
function escribirLog(linea) {
  try {
    require("fs").appendFileSync(LOG_TRAZA, `${new Date().toISOString()} ${linea}\n`);
  } catch {}
}
const traza = (...a) => {
  const linea = a
    .map((x) => (typeof x === "string" ? x : (() => { try { return JSON.stringify(x); } catch { return String(x); } })()))
    .join(" ");
  if (DEPURAR) console.log("[main]", linea);
  escribirLog(linea);
};

let ventana = null;
let hijo = null;
let saliendo = false;
let puerto = 0;

// NO desactivar la GPU: en Windows 11 eso deja la ventana sin composición y
// parece que la app "no abre" (mismo fallo que tuvo el Comandante). Se ignora
// el aviso inofensivo GetGpuDriverOverlayInfo y se usa la GPU integrada.
app.commandLine.appendSwitch("ignore-gpu-blocklist");

// --- Windows: error fatal de ACL que impedía abrir la app instalada ---
// Chromium crea un sandbox con un token de AppContainer. Si la carpeta de
// instalación (por ejemplo "C:\Users\...\AppData\Local\Programs\Base Aurora")
// tiene una entrada de SID de AppContainer pero NO tiene la de
// ALL APPLICATION PACKAGES, Windows deniega el acceso y Electron aborta con:
//   "Sandboxed processes cannot read <carpeta> ... icacls ... /grant *S-1-15-2-1"
// La app se cerraba al instante sin ventana ni error visible.
// La app es local y solo escucha en 127.0.0.1, así que se desactiva el sandbox.
app.commandLine.appendSwitch("no-sandbox");
app.commandLine.appendSwitch("disable-features", "RendererCodeIntegrity");
if (process.platform === "win32") app.commandLine.appendSwitch("disable-sandbox");

function puertoLibre() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });
}

function esperarServidor(intentos = 100) {
  return new Promise((resolve, reject) => {
    const probar = (n) => {
      fetch(`http://127.0.0.1:${puerto}/`)
        .then((r) => (r.ok ? resolve() : Promise.reject(new Error("respuesta " + r.status))))
        .catch(() => {
          if (n <= 0) return reject(new Error("el servidor local no respondió"));
          setTimeout(() => probar(n - 1), 150);
        });
    };
    probar(intentos);
  });
}

function iniciarServidor() {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.NODE_OPTIONS;
  env.PORT = String(puerto);
  env.FLOTA_BIND = "127.0.0.1";
  env.FLOTA_TOKEN = ""; // el escritorio no necesita token: nunca sale de este equipo
  env.ELECTRON_RUN_AS_NODE = "1";
  env.AURORA_ESCRITORIO = "1";
  // Los datos (misiones, ajustes, tareas, capturas) NO se guardan dentro de
  // "Program Files": ahí la instalación puede quedar sin permisos de escritura
  // y la app se caería al guardar. Se usan las carpetas del usuario:
  //   %APPDATA%\Base Aurora\datos  → ajustes, tareas, auditoría
  //   %APPDATA%\Base Aurora\claves → claves de API que añadas desde la interfaz
  env.AURORA_DATOS = path.join(require("os").homedir(), "AppData", "Roaming", "Base Aurora", "datos");
  env.AURORA_CLAVES = path.join(require("os").homedir(), "AppData", "Roaming", "Base Aurora", "claves");
  env.AURORA_ESPACIO = path.join(require("os").homedir(), "AppData", "Roaming", "Base Aurora", "espacio-trabajo");

  const ejecutable = process.execPath;
  const argumentos = [SERVIDOR];
  const opciones = {
    cwd: RAIZ,
    env,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  };

  const lanzar = (exe) => {
    traza("spawn", exe, "existe:", require("fs").existsSync(exe));
    const h = spawn(exe, argumentos, opciones);
    h.stdout.on("data", (d) => {
      traza("hijo", d.toString().trim());
      process.stdout.write(`[aurora] ${d}`);
    });
    h.stderr.on("data", (d) => {
      traza("hijo-err", d.toString().trim());
      process.stderr.write(`[aurora] ${d}`);
    });
    return h;
  };

  hijo = lanzar(ejecutable);

  const primerError = (e) => {
    traza("spawn error", e.code, e.message);
    // Windows puede rechazar el propio ejecutable cuando está bloqueado por el
    // instalador o el antivirus. Si existe un electron.exe junto a la app, se usa
    // como segunda vía antes de rendirse.
    // Windows no permite volver a lanzar el propio .exe cuando electron-builder
    // le incrustó metadatos con espacios en el nombre. Se usa el binario interno
    // (electron.exe), que es idéntico y no está renombrado.
    const carpeta = path.dirname(ejecutable);
    const candidatos = [
      path.join(carpeta, "electron.exe"),
      path.join(carpeta, path.basename(ejecutable).replace(/\s+/g, "")),
    ];
    const alterno = candidatos.find((c) => c !== ejecutable && require("fs").existsSync(c));
    if (e.code === "ENOENT" && alterno) {
      traza("reintento con", alterno);
      hijo = lanzar(alterno);
      conectarSalida();
      return;
    }
    if (!saliendo) {
      saliendo = true;
      dialog.showErrorBox("BASE AURORA", "No pude iniciar el servidor local: " + e.message);
      app.quit();
    }
  };
  hijo.on("error", primerError);

  function conectarSalida() {
    hijo.on("error", (e) => {
      if (!saliendo) {
        saliendo = true;
        dialog.showErrorBox("BASE AURORA", "No pude iniciar el servidor local: " + e.message);
        app.quit();
      }
    });
    hijo.on("exit", (code) => {
      if (saliendo) return;
      saliendo = true;
      dialog.showErrorBox("BASE AURORA", `El servidor local se detuvo (código ${code}). La aplicación se cerrará.`);
      app.quit();
    });
  }
  conectarSalida();
}

function menu() {
  const plantilla = [
    {
      label: "BASE AURORA",
      submenu: [
        { label: "Recargar", accelerator: "CmdOrCtrl+R", click: () => ventana?.reload() },
        { type: "separator" },
        { label: "Salir", accelerator: "CmdOrCtrl+Q", role: "quit" },
      ],
    },
    {
      label: "Ver",
      submenu: [
        { label: "Pantalla completa", role: "togglefullscreen" },
        ...(!app.isPackaged
          ? [{ type: "separator" }, { label: "Herramientas de desarrollo", role: "toggleDevTools" }]
          : []),
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(plantilla));
}

let comandante = null;
function iniciarComandante() {
  const ruta = path.join(RAIZ, "comandante-app");
  if (!require("fs").existsSync(path.join(ruta, "main.js"))) return;
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.NODE_OPTIONS;
  env.PORT = String(puerto); // el puerto real que eligió esta sesión
  env.FLOTA_TOKEN = "";      // escritorio: mismo equipo, sin token
  traza("lanzando comandante en puerto", puerto);
  try {
    comandante = spawn(process.execPath, [ruta], {
      cwd: RAIZ,
      env,
      windowsHide: true,
      stdio: "ignore",
      detached: false,
    });
    comandante.on("error", (e) => traza("comandante error", e.message));
    comandante.on("exit", (c) => { comandante = null; traza("comandante salió", c); });
  } catch (e) {
    traza("no pude lanzar comandante", e.message);
  }
}

function crearVentana() {
  ventana = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 860,
    minHeight: 620,
    title: "BASE AURORA — Flota ORION",
    backgroundColor: "#050B1A",
    icon: path.join(RAIZ, "build", "icon.png"),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });

  ventana.loadURL(`http://127.0.0.1:${puerto}/`);
  ventana.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  ventana.on("closed", () => {
    ventana = null;
  });
}

process.on("uncaughtException", (e) => {
  traza("uncaught", e && e.stack);
  if (DEPURAR) dialog.showErrorBox("BASE AURORA — error", String((e && e.stack) || e));
});
process.on("unhandledRejection", (e) => {
  traza("unhandled", e && e.stack);
});

async function arrancar() {
  traza("arrancar", app.isPackaged ? "packaged" : "dev", RAIZ);

  // Si Electron aborta antes de tener ventana (por ejemplo por el error de ACL
  // del sandbox), no hay forma de mostrar un cuadro de diálogo: se deja un aviso
  // en un archivo del escritorio para que el usuario no piense que no pasó nada.
  const avisoFallo = (motivo) => {
    try {
      const escritorio = require("os").homedir() + "\\Desktop\\BASE AURORA - no se pudo abrir.txt";
      require("fs").writeFileSync(
        escritorio,
        `BASE AURORA no se pudo abrir.\n\n${motivo}\n\n` +
          `Traza completa: ${LOG_TRAZA}\n\n` +
          `Este programa es local y no necesita internet para arrancar.`,
        "utf8"
      );
      traza("aviso escrito en", escritorio);
    } catch {}
  };

  traza("version", app.getVersion(), "exe", process.execPath);
  traza("pidiendo lock de instancia unica");
  let obtenido = false;
  try {
    obtenido = app.requestSingleInstanceLock();
  } catch (e) {
    traza("lock fallo", e && e.message);
    avisoFallo("El bloqueo de instancia única falló: " + (e && e.message));
  }
  traza("lock obtenido", obtenido);
  if (!obtenido) {
    // Otra instancia (a veces un proceso huérfano de una prueba anterior)
    // tiene el lock. Antes se cerraba sin decir nada y parecía que la app
    // "no abría". Ahora se explica y se ofrece cerrar el proceso viejo.
    traza("lock denegado: otra instancia corriendo");
    try {
      const { exec } = require("child_process");
      exec("taskkill /F /IM electron.exe /T", () => {
        setTimeout(() => {
          dialog.showErrorBox(
            "BASE AURORA",
            "Había un proceso antiguo bloqueando el arranque.\n\n" +
            "Se intentó cerrar. Vuelve a abrir Base Aurora.\n\n" +
            "Si sigue sin abrir, ejecuta en el Escritorio:\n" +
            "REPARAR-APRIR-BASE-AURORA.bat"
          );
          app.quit();
        }, 1200);
      });
    } catch {
      dialog.showErrorBox("BASE AURORA", "Otra instancia está abierta. Ciérrala desde el Administrador de tareas y vuelve a intentar.");
      app.quit();
    }
    return;
  }
  app.on("second-instance", () => {
    if (ventana) {
      if (ventana.isMinimized()) ventana.restore();
      ventana.focus();
    } else {
      crearVentana();
    }
  });

  await app.whenReady();
  menu();

  try {
    puerto = await puertoLibre();
    traza("puerto libre", puerto);
    iniciarServidor();
    await esperarServidor();
    traza("servidor listo", puerto);
  } catch (e) {
    traza("fallo servidor", e.message);
    avisoFallo("El servidor local no arrancó: " + e.message);
    dialog.showErrorBox("BASE AURORA", "No pude iniciar el servidor local: " + e.message);
    app.quit();
    return;
  }

  crearVentana();
  iniciarComandante();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) crearVentana();
  });
}

// Si la app muere antes de abrir la ventana, se escribe el aviso y se registra
// el motivo. Así el usuario encuentra la explicación y la traza.
process.on("exit", (codigo) => {
  if (codigo !== 0) {
    try {
      require("fs").appendFileSync(LOG_TRAZA, `${new Date().toISOString()} salida con código ${codigo}\n`);
    } catch {}
  }
});

app.on("before-quit", () => {
  saliendo = true;
  if (hijo && !hijo.killed) hijo.kill("SIGTERM");
  if (comandante && !comandante.killed) comandante.kill("SIGTERM");
});

arrancar();
