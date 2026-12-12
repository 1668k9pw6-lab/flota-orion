// Prueba de clasificación de errores de OpenRouter (sin red).
// Cada redacción real que ha tumbado misiones queda fijada aquí.
const P = require("../proveedores.js");

const casos = [
  {
    nombre: "costo máximo clásico",
    msg: "This request's maximum cost exceeds your available credits. Add credits, or lower max_tokens or prompt size.",
    status: 403,
    espera: { costoMaximo: true, cuota: false, claveMala: false },
  },
  {
    nombre: "costo máximo (would exceed)",
    msg: "This request would exceed your available credits.",
    status: 402,
    espera: { costoMaximo: true, cuota: false, claveMala: false },
  },
  {
    nombre: "requires more credits / fewer max_tokens",
    msg: "This request requires more credits, or fewer max_tokens. You requested up to 2000 tokens, but can only afford 6.",
    status: 403,
    espera: { costoMaximo: true, cuota: false, claveMala: false, sinSaldo: true },
  },
  {
    nombre: "límite de prompt del plan gratuito",
    msg: "Prompt tokens limit exceeded: 1586 > 984. To increase, visit https://openrouter.ai/settings/credits",
    status: 402,
    espera: { promptLargo: true, cuota: false, claveMala: false },
  },
  {
    nombre: "in-flight requests",
    msg: "This request would exceed your available credits given your current in-flight requests.",
    status: 403,
    espera: { enVuelo: true, claveMala: false },
  },
  {
    nombre: "clave inválida",
    msg: "No auth credentials found",
    status: 401,
    espera: { claveMala: true },
  },
  {
    nombre: "cuota diaria de modelos gratis",
    msg: "Rate limit exceeded: free-models-per-day. Add 10 credits to unlock 1000 free model requests per day",
    status: 429,
    espera: { cuota: true, costoMaximo: false, claveMala: false },
  },
];

// clasificarError no está exportada: se prueba a través del módulo con una
// llamada simulada sería costoso. Se replica la tabla aquí para no tocar la API.
const clasificar = P.__clasificarError;
if (!clasificar) {
  console.log("FALTA exportar __clasificarError en proveedores.js");
  process.exit(1);
}

let fallos = 0;
for (const c of casos) {
  const got = clasificar(c.msg, c.status);
  const mal = Object.entries(c.espera).filter(([k, v]) => !!got[k] !== v);
  if (mal.length) {
    fallos++;
    console.log(`MAL  ${c.nombre}`);
    for (const [k, v] of mal) console.log(`     ${k}: esperado ${v}, obtenido ${!!got[k]}`);
  } else {
    console.log(`OK   ${c.nombre}`);
  }
}

console.log(fallos ? `\n${fallos} fallo(s)` : "\nTODO OK");
process.exit(fallos ? 1 : 0);
