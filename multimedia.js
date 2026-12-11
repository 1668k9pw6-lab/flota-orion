// ===== MULTIMEDIA: ver imágenes =====
// El modelo de texto no puede leer una foto. Aquí se manda el archivo real a un
// modelo multimodal y se devuelve una descripción útil para el informe.
// Si el proveedor no puede, se devuelve el motivo: nunca se inventa.
//
// NOTA: la transcripción de audio está CANCELADA por decisión de Sebas (11-dic).
// Para dictar tareas se usa el micrófono de la barra de chat (Web Speech).

const PROVEEDORES = require("./proveedores.js");

const MAX_IMAGEN = 8 * 1024 * 1024;   // 8 MB por imagen

function tipoImagen(tipo, nombre) {
  const t = String(tipo || "").toLowerCase();
  if (t.startsWith("image/")) return t;
  const ext = String(nombre || "").toLowerCase().split(".").pop();
  return { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", bmp: "image/bmp" }[ext] || "";
}

const SISTEMA_VISION = `Eres el ojo de la flota ORION. Miras la imagen de verdad y describes lo que hay.
No especulas: si algo no se ve, dices que no se ve. Español claro, sin relleno.
Nunca digas "no puedo ver imágenes": tú sí las ves.`;

/**
 * Describe una imagen real. Devuelve { ok, texto } o { ok:false, motivo }.
 * `encargo` es la misión del usuario: la descripción se orienta a eso.
 */
async function describirImagen(buf, tipo, nombre, encargo = "") {
  const mime = tipoImagen(tipo, nombre);
  if (!mime) return { ok: false, motivo: "formato de imagen no reconocido" };
  if (buf.length > MAX_IMAGEN) return { ok: false, motivo: `imagen demasiado grande (${(buf.length / 1048576).toFixed(1)} MB, máximo 8 MB)` };

  const pregunta = encargo
    ? `La persona pidió esto: "${String(encargo).slice(0, 600)}". Describe la imagen pensando en responder a eso.`
    : "Describe la imagen para un informe.";

  const instruccion = `${pregunta}

Devuelve exactamente estas líneas:
CONTENIDO: <qué se ve, en 2-4 frases concretas: objetos, personas, lugar, ambiente>
TEXTO VISIBLE: <transcribe todo texto legible; si no hay, escribe "ninguno">
DETALLES: <colores dominantes, marcas o logos reconocibles, estado o anomalías>
PARA LA MISIÓN: <una frase con lo que esta imagen aporta a lo que se pidió>`;

  try {
    const r = await PROVEEDORES.llamarMultimodal(
      SISTEMA_VISION,
      [{
        role: "user",
        content: [
          { type: "text", text: instruccion },
          { type: "image_url", image_url: { url: `data:${mime};base64,${buf.toString("base64")}` } },
        ],
      }],
      { capacidad: "vision", maxTokens: 800, temperatura: 0.2 }
    );
    return { ok: true, texto: r.texto, modelo: r.modelo };
  } catch (e) {
    return { ok: false, motivo: e.message };
  }
}

function esImagen(tipo, nombre) { return !!tipoImagen(tipo, nombre); }

module.exports = { describirImagen, esImagen, MAX_IMAGEN };
