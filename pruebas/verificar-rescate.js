// Prueba determinista del rescate de código (sin llamar a ningún modelo).
// Comprueba que el código que el agente imprime en markdown termina en disco.
const fs = require("fs");
const os = require("os");
const path = require("path");

const base = fs.mkdtempSync(path.join(os.tmpdir(), "aurora-rescate-"));
process.env.AURORA_DATOS = path.join(base, "datos");
process.env.AURORA_ESPACIO = path.join(base, "espacio");
process.env.FLOTA_RUTAS_PERMITIDAS = process.env.AURORA_ESPACIO;

// El permiso de escritura vive en los ajustes: se activa "pc" apuntando al espacio
// temporal para que la prueba no toque nada real del equipo.
require("../ajustes.js").actualizar({ codigo: "pc" });

const M = require("../motor.js");

const casos = [
  {
    nombre: "bloque completo con nombre de archivo en la tarea",
    tarea: "Guarda el código del juego en un archivo llamado snake_game.py en el escritorio.",
    respuesta: "Aquí tienes el juego:\n\n```python\nimport pygame\nprint('snake listo')\n# relleno para pasar el mínimo de 40 caracteres\n```\n\nEjecútalo con python snake_game.py",
    esperado: "snake_game.py",
  },
  {
    nombre: "bloque SIN cierre (respuesta truncada)",
    tarea: "Crea un archivo hola.py que salude.",
    respuesta: "Claro:\n\n```python\nprint('hola')\nfor i in range(10):\n    print(i)\n# aquí se cortó",
    esperado: "hola.py",
    incompleto: true,
  },
  {
    nombre: "sin nombre en la tarea: se usa la extensión del lenguaje",
    tarea: "Escribe el código de un semáforo simple.",
    respuesta: "```javascript\nconst t = ['rojo','amarillo','verde'];\nconsole.log(t);\n```",
    esperado: "codigo.js",
  },
  {
    nombre: "no debe rescatar: respuesta sin código",
    tarea: "Crea un archivo notas.txt",
    respuesta: "No pude hacerlo, no tengo permiso.",
    esperado: "",
  },
];

let fallos = 0;
for (const c of casos) {
  const antes = new Set(fs.readdirSync(base, { recursive: true }).map(String));
  const r = M.rescatarCodigo(c.tarea, "", c.respuesta, "ingeniero");
  const despues = fs.readdirSync(base, { recursive: true }).map(String);
  const nuevos = despues.filter(
    (f) => !antes.has(f) && fs.statSync(path.join(base, f)).isFile()
  );
  // La ruta pedida se intenta primero; el sistema puede guardarla en la raíz del
  // proyecto (cwd) si el permiso de escritura la incluye. Se buscan ambas.
  const enProyecto = fs.existsSync(path.join(process.cwd(), c.esperado || "\0"))
    ? c.esperado
    : "";
  const encontrado = nuevos.find((f) => path.basename(f) === c.esperado) || enProyecto;

  const ok = c.esperado ? !!encontrado && !!r : !r && nuevos.length === 0;
  if (!ok) fallos++;
  console.log(`${ok ? "OK  " : "MAL "} ${c.nombre}`);
  console.log(`     archivo: ${encontrado || "(ninguno)"}  evidencia: ${r ? r.slice(0, 90) : "(vacía)"}`);
  if (c.incompleto && r) {
    const aviso = /puede estar incompleto/.test(r);
    if (!aviso) { fallos++; console.log("     MAL: falta el aviso de archivo incompleto"); }
    else console.log("     OK  aviso de archivo incompleto presente");
  }
}

console.log(fallos ? `\n${fallos} fallo(s)` : "\nTODO OK");
process.exit(fallos ? 1 : 0);
