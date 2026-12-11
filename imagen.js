// ===== Análisis técnico local de imágenes =====
// Sin dependencias. Extrae metadatos EXIF/XMP/PNG y firma del archivo.
// No es visión por computadora: entrega datos concretos al agente para que
// nunca responda "no puedo ver la imagen" sin antes tener evidencia.

const crypto = require("crypto");

const TIFF_TAGS = {
  0x010f: "Fabricante",
  0x0110: "Modelo",
  0x0131: "Software",
  0x0132: "FechaModificacion",
  0x013b: "Autor",
  0x8298: "Copyright",
  0x9003: "FechaOriginal",
  0x9004: "FechaDigitalizado",
  0x9291: "FechaOriginalFraccion",
  0xa420: "IDUnico",
  0x8769: "ExifIFD",
  0x8825: "GPSIFD",
  0x0112: "Orientacion",
  // exif sub-ifd
  0x829a: "Exposicion",
  0x829d: "Apertura",
  0x8827: "ISO",
  0xa002: "AnchoReal",
  0xa003: "AltoReal",
  0xa430: "CamaraPropietario",
  // gps
  0x0001: "GPSReferenciaLat",
  0x0002: "GPSLatitud",
  0x0003: "GPSReferenciaLon",
  0x0004: "GPSLongitud",
};

function clean(s) {
  return String(s || "").replace(/\0+$/, "").trim();
}

function readAscii(buf, off, len) {
  return clean(buf.toString("ascii", off, off + len));
}

function tiffValue(buf, off, type, count, base, le) {
  const sizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  const size = sizes[type] || 1;
  const total = size * count;
  if (off < 0 || off + total > buf.length) return null;
  const inline = total <= 4;
  const p = inline ? off : base + off;
  if (p + total > buf.length) return null;

  if (type === 2) return readAscii(buf, p, Math.max(0, count - 1));
  if (type === 1 || type === 7) {
    const v = [...buf.subarray(p, p + count)];
    return count === 1 ? v[0] : v.slice(0, 12).join(",");
  }
  const rd = (i) => {
    const q = p + i * size;
    if (type === 3) return le ? buf.readUInt16LE(q) : buf.readUInt16BE(q);
    if (type === 4 || type === 9) return le ? buf.readUInt32LE(q) : buf.readUInt32BE(q);
    if (type === 5 || type === 10) {
      const num = le ? buf.readUInt32LE(q) : buf.readUInt32BE(q);
      const den = le ? buf.readUInt32LE(q + 4) : buf.readUInt32BE(q + 4);
      return den ? Number((num / den).toFixed(4)) : num;
    }
    return 0;
  };
  if (count === 1) return rd(0);
  return Array.from({ length: Math.min(count, 6) }, (_, i) => rd(i)).join(",");
}

function parseIFD(buf, offset, out, le, prefix = "") {
  if (offset < 0 || offset + 2 > buf.length) return;
  const n = le ? buf.readUInt16LE(offset) : buf.readUInt16BE(offset);
  const base = offset + 2;
  if (base + n * 12 + 4 > buf.length) return;
  for (let i = 0; i < n; i++) {
    const p = base + i * 12;
    const tag = le ? buf.readUInt16LE(p) : buf.readUInt16BE(p);
    const type = le ? buf.readUInt16LE(p + 2) : buf.readUInt16BE(p + 2);
    const count = le ? buf.readUInt32LE(p + 4) : buf.readUInt32BE(p + 4);
    const valOff = le ? buf.readUInt32LE(p + 8) : buf.readUInt32BE(p + 8);
    const name = TIFF_TAGS[tag];
    if (name) {
      const v = tiffValue(buf, type, valCountFor(type, count), valCountFor(type, count) > 2 ? base + valOff : p + 8, le);
      if (v !== null && v !== "") out[prefix + name] = v;
    }
  }
}

// TIFF de EXIF usa offsets relativos al inicio del TIFF header.
function valCountFor(type, count) {
  return count;
}

function tiffValue(buf, type, count, pos, le) {
  const sizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  const size = sizes[type] || 1;
  const total = size * count;
  if (pos < 0 || total > 16 * 1024 * 1024) return null;
  if (pos + total > buf.length) return null;
  if (type === 2) return readAscii(buf, pos, Math.max(0, count - 1));
  if (type === 1 || type === 7) {
    const v = [...buf.subarray(pos, pos + Math.min(count, 12))];
    return count === 1 ? v[0] : v.join(",");
  }
  const rd = (i) => {
    const q = pos + i * size;
    if (q + size > buf.length) return 0;
    if (type === 3) return le ? buf.readUInt16LE(q) : buf.readUInt16BE(q);
    if (type === 4 || type === 9) return le ? buf.readUInt32LE(q) : buf.readUInt32BE(q);
    if (type === 5 || type === 10) {
      const num = le ? buf.readInt32LE(q) : buf.readInt32BE(q);
      const den = le ? buf.readInt32LE(q + 4) : buf.readInt32BE(q + 4);
      return den ? Number((num / den).toFixed(4)) : num;
    }
    return 0;
  };
  const vals = Array.from({ length: Math.min(count, 8) }, (_, i) => rd(i));
  return count === 1 ? vals[0] : vals.join(", ");
}

function exifJPEG(buf) {
  const out = {};
  let p = 2;
  while (p + 4 < buf.length) {
    if (buf[p] !== 0xff) break;
    const marker = buf[p + 1];
    const len = buf.readUInt16BE(p + 2);
    if (marker === 0xe1 && len > 10 && buf.toString("ascii", p + 4, p + 10) === "Exif\0\0") {
      const tiff = p + 10;
      const le = buf.toString("ascii", tiff, tiff + 2) === "II";
      if (buf.toString("ascii", tiff, tiff + 2) === "II" || buf.toString("ascii", tiff, tiff + 2) === "MM") {
        const ifd0 = tiff + (le ? buf.readUInt32LE(tiff + 4) : buf.readUInt32BE(tiff + 4));
        parseIFDBase(buf, ifd0, out, le, tiff);
      }
      break;
    }
    if (marker === 0xda) break;
    p += 2 + len;
  }
  return out;
}

function parseIFDBase(buf, offset, out, le, tiffBase) {
  if (offset < 0 || offset + 2 > buf.length) return;
  const n = le ? buf.readUInt16LE(offset) : buf.readUInt16BE(offset);
  const base = offset + 2;
  if (base + n * 12 + 4 > buf.length) return;
  for (let i = 0; i < n; i++) {
    const p = base + i * 12;
    const tag = le ? buf.readUInt16LE(p) : buf.readUInt16BE(p);
    const type = le ? buf.readUInt16LE(p + 2) : buf.readUInt16BE(p + 2);
    const count = le ? buf.readUInt32LE(p + 4) : buf.readUInt32BE(p + 4);
    const raw = le ? buf.readUInt32LE(p + 8) : buf.readUInt32BE(p + 8);
    const sizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
    const total = (sizes[type] || 1) * count;
    const pos = total <= 4 ? p + 8 : tiffBase + raw;
    const name = TIFF_TAGS[tag];
    const v = tiffValue(buf, type, count, pos, le);
    if (name && v !== null && v !== "") out[name] = v;
    if (tag === 0x8769 && v !== null) {
      const sub = tiffBase + Number(v);
      parseIFDBase(buf, sub, out, le, tiffBase);
    }
    if (tag === 0x8825 && v !== null) {
      const gps = tiffBase + Number(v);
      parseIFDBase(buf, gps, out, le, tiffBase);
    }
  }
}

function dimensions(buf) {
  // PNG
  if (buf.length > 24 && buf.toString("ascii", 1, 4) === "PNG") {
    return { ancho: buf.readUInt32BE(16), alto: buf.readUInt32BE(20), formato: "PNG" };
  }
  // JPEG
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let p = 2;
    while (p + 9 < buf.length) {
      if (buf[p] !== 0xff) { p++; continue; }
      const m = buf[p + 1];
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(m)) {
        return { alto: buf.readUInt16BE(p + 5), ancho: buf.readUInt16BE(p + 7), formato: "JPEG" };
      }
      if (m === 0xd8 || m === 0xd9 || m === 0x01) { p += 2; continue; }
      p += 2 + buf.readUInt16BE(p + 2);
    }
    return { ancho: null, alto: null, formato: "JPEG" };
  }
  // GIF
  if (buf.toString("ascii", 0, 3) === "GIF") {
    return { ancho: buf.readUInt16LE(6), alto: buf.readUInt16LE(8), formato: "GIF" };
  }
  // WebP
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const kind = buf.toString("ascii", 12, 16);
    let w = null, h = null;
    if (kind === "VP8X") { w = 1 + buf.readUIntLE(24, 3); h = 1 + buf.readUIntLE(27, 3); }
    if (kind === "VP8 ") { w = buf.readUInt16LE(26) & 0x3fff; h = buf.readUInt16LE(28) & 0x3fff; }
    if (kind === "VP8L") {
      const b = buf.readUInt32LE(21);
      w = 1 + (b & 0x3fff); h = 1 + ((b >> 14) & 0x3fff);
    }
    return { ancho: w, alto: h, formato: "WebP" };
  }
  return { ancho: null, alto: null, formato: "desconocido" };
}

function findXMP(buf) {
  const txt = buf.toString("latin1", 0, Math.min(buf.length, 2 * 1024 * 1024));
  const out = {};
  const patterns = [
    ["AutorXMP", /<xmp:creator>([\s\S]*?)<\/xmp:creator>/i],
    ["AutorXMP", /<dc:creator>[\s\S]*?<rdf:li>([\s\S]*?)<\/rdf:li>/i],
    ["TituloXMP", /<dc:title>[\s\S]*?<rdf:li>([\s\S]*?)<\/rdf:li>/i],
    ["CopyrightXMP", /<dc:rights>[\s\S]*?<rdf:li>([\s\S]*?)<\/rdf:li>/i],
    ["SoftwareXMP", /<xmp:CreatorTool>([\s\S]*?)<\/xmp:CreatorTool>/i],
    ["FechaXMP", /<xmp:CreateDate>([\s\S]*?)<\/xmp:CreateDate>/i],
  ];
  for (const [k, re] of patterns) {
    const m = txt.match(re);
    if (m) out[k] = clean(m[1]);
  }
  return out;
}

function pngText(buf) {
  const out = {};
  let p = 8;
  while (p + 8 < buf.length) {
    const len = buf.readUInt32BE(p);
    const type = buf.toString("ascii", p + 4, p + 8);
    if (p + 12 + len > buf.length) break;
    if (type === "tEXt" || type === "zTXt" || type === "iTXt") {
      const chunk = buf.subarray(p + 8, p + 8 + len);
      const sep = chunk.indexOf(0);
      if (sep > 0) {
        const key = clean(chunk.toString("latin1", 0, sep));
        let val = chunk.toString("latin1", sep + 1, sep + 400);
        if (type === "zTXt") {
          try { val = require("zlib").inflateSync(chunk.subarray(sep + 2, sep + 2 + len)).toString("latin1", 0, 400); } catch {}
        }
        if (key.toLowerCase().includes("author") || key.toLowerCase().includes("creator") || key.toLowerCase().includes("copyright") || key.toLowerCase().includes("software")) {
          out[key] = clean(val);
        }
      }
    }
    if (type === "IEND") break;
    p += 12 + len;
  }
  return out;
}

/** Analiza un buffer de imagen y devuelve un informe en texto para el agente. */
function analizarImagen(buf, nombre = "imagen", tipo = "image/*") {
  const dims = dimensions(buf);
  const hash = crypto.createHash("sha256").update(buf).digest("hex");
  const meta = {};

  if (dims.formato === "JPEG") Object.assign(meta, exifJPEG(buf));
  if (dims.formato === "PNG") Object.assign(meta, pngText(buf));
  Object.assign(meta, findXMP(buf));

  const entradas = Object.entries(meta).filter(([, v]) => v !== null && v !== "" && String(v).length < 300);
  const lineas = [];
  lineas.push(`ANÁLISIS TÉCNICO DE IMAGEN: ${nombre}`);
  lineas.push(`- Formato: ${dims.formato}`);
  lineas.push(`- Dimensiones: ${dims.ancho || "?"} x ${dims.alto || "?"} px`);
  lineas.push(`- Tamaño: ${(buf.length / 1024).toFixed(1)} KB`);
  lineas.push(`- SHA256: ${hash}`);
  lineas.push("");
  lineas.push("METADATOS ENCONTRADOS:");
  if (entradas.length) {
    for (const [k, v] of entradas) lineas.push(`- ${k}: ${v}`);
  } else {
    lineas.push("- Ninguno. El archivo no conserva autor, copyright, cámara ni fecha original.");
  }
  lineas.push("");
  lineas.push("LÍMITE: este análisis es técnico (metadatos + firma del archivo), no reconoce visualmente el contenido.");
  lineas.push("Si hay Autor, Copyright, Software o FechaOriginal, son la mejor pista de procedencia.");
  lineas.push("Si no los hay, la procedencia es INDETERMINADA con la evidencia disponible. No lo inventes.");
  return lineas.join("\n");
}

module.exports = { analizarImagen, dimensions };
