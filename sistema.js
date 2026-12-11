// ===== ACCESO AL SISTEMA REAL =====
// Comandos de diagnóstico con lista blanca estricta + captura de pantalla.
// Todo queda en auditoría. Nada destructivo, nada de redirecciones ni encadenados.

const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const { DATOS } = require("./rutas.js");
const DIR_CAP = path.join(DATOS, "capturas");
if (!fs.existsSync(DIR_CAP)) fs.mkdirSync(DIR_CAP, { recursive: true });
const LOG = path.join(DATOS, "auditoria.log");

// primer token permitido (solo lectura / diagnóstico)
const PERMITIDOS = new Set([
  "dir", "tasklist", "ipconfig", "systeminfo", "whoami", "hostname", "netstat",
  "get-process", "get-service", "get-childitem", "get-date", "get-volume",
  "get-netadapter", "get-dnsclientcache", "get-computerinfo", "ver", "where",
  "ping", "nslookup", "arp", "route", "tree", "type", "findstr", "get-filehash",
  "wmic", "driverquery", "query", "fsutil", "chkdsk",
]);

// fragmentos prohibidos en cualquier posición
const PROHIBIDO = [
  "rm ", "del ", "erase ", "rmdir", "remove-item", "stop-process", "kill",
  "format", "diskpart", "set-", "new-item", "out-file", "invoke-", "start-process",
  "curl", "wget", "ssh", "ftp", "reg add", "reg delete", "shutdown", "restart",
  ">", "|", ";", "&&", "`", "$(", "& ",
];

function auditar(agente, comando, resultado) {
  try {
    const linea = `${new Date().toISOString()} | ${agente} | ${comando} | ${resultado.slice(0, 120).replace(/\s+/g, " ")}\n`;
    fs.appendFileSync(LOG, linea, "utf8");
  } catch {}
}

function validar(comando) {
  const c = String(comando || "").trim();
  if (!c) throw new Error("comando vacío");
  if (c.length > 200) throw new Error("comando demasiado largo");
  const bajo = c.toLowerCase();
  for (const p of PROHIBIDO) {
    if (bajo.includes(p)) throw new Error(`fragmento bloqueado: "${p.trim()}"`);
  }
  const primero = bajo.split(/\s+/)[0];
  if (!PERMITIDOS.has(primero)) {
    throw new Error(
      `comando no permitido: "${primero}". Permitidos: ${[...PERMITIDOS].slice(0, 14).join(", ")}…`
    );
  }
  return c;
}

function ejecutar(comando, { timeout = 20000 } = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", comando],
      { timeout, maxBuffer: 400 * 1024, windowsHide: true },
      (err, stdout, stderr) => {
        if (err && !stdout) return reject(new Error(stderr || err.message));
        resolve(String(stdout || "").trim() || String(stderr || "").trim() || "(sin salida)");
      }
    );
  });
}

/** ejecuta un comando de la lista blanca */
async function comandoSistema(agente, comando) {
  const cmd = validar(comando);
  let salida;
  try {
    salida = await ejecutar(cmd);
  } catch (e) {
    salida = "ERROR: " + e.message;
  }
  auditar(agente, cmd, salida);
  return salida.slice(0, 6000);
}

/** captura de pantalla real del equipo */
function capturarPantalla(agente) {
  const nombre = `cap-${Date.now()}.png`;
  const destino = path.join(DIR_CAP, nombre);
  const ps = `
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$b = [System.Windows.Forms.SystemInformation]::VirtualScreen
$bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($b.Left, $b.Top, 0, 0, $bmp.Size)
$bmp.Save('${destino.replace(/\\/g, "\\\\")}', [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Output 'ok'
`;
  return new Promise((resolve) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-Command", ps],
      { timeout: 20000, windowsHide: true },
      (err, stdout) => {
        if (err || !fs.existsSync(destino)) {
          const msg = "ERROR: no se pudo capturar la pantalla (" + (err ? err.message.slice(0, 80) : "sin archivo") + ")";
          auditar(agente, "captura", msg);
          return resolve(msg);
        }
        const kb = (fs.statSync(destino).size / 1024).toFixed(0);
        auditar(agente, "captura", nombre);
        resolve(`Captura guardada: /capturas/${nombre} (${kb} KB). Puedes citarla en el informe como [FOTO: /capturas/${nombre}]`);
      }
    );
  });
}

module.exports = { comandoSistema, capturarPantalla, DIR_CAP, LOG };
