const m = require("../motor.js");

const plan = [
  "OBJETIVO: Crear un archivo ejecutable (.exe) en el escritorio que muestre Hello World al abrirlo.",
  "PLAN",
  "OBJETIVO: crear exe",
  "ASIGNACIÓN:",
  "- INGENIERO: Crear un script en Python que muestre Hello World en una ventana.",
  "- INGENIERO: Convertir el script a un archivo ejecutable usando PyInstaller.",
  "ORDEN: INGENIERO → INGENIERO",
].join("\n");

console.log("asignados:", JSON.stringify(m.detectarAsignados(plan)));
console.log("tareas ingeniero:", JSON.stringify(m.extraerTareas(plan, "INGENIERO")));
