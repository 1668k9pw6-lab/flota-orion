// ===== GENERADOR SEGURO DE .exe DE MENSAJE =====
// Crea un ejecutable Windows pequeño y fijo que abre una ventana con un texto.
// No compila código del modelo, no ejecuta comandos, no descarga nada.
// Es una plantilla PE32 de 2 KB: solo MessageBoxW + ExitProcess de user32/kernel32.
// El único contenido variable son las dos cadenas (título y mensaje).

const fs = require("fs");
const path = require("path");

const IMAGE_BASE = 0x400000;
const RVA_TEXTO = 0x1000;
const RVA_IDATA = 0x2000;
const RVA_TITULO = 0x2100;
const RVA_MENSAJE = 0x2180;
const RVA_ILT_USER32 = 0x2040;
const RVA_ILT_KERNEL32 = 0x2050;
const RVA_IAT_USER32 = 0x2060;
const RVA_IAT_KERNEL32 = 0x2068;
const RVA_NOMBRE_USER32 = 0x2080;
const RVA_NOMBRE_KERNEL32 = 0x2090;
const RVA_MSGBOXW = 0x20a0;
const RVA_EXITPROCESS = 0x20c0;
const MAX_MENSAJE = 220;
const MAX_TITULO = 50;

function u16(b, o, v) { b.writeUInt16LE(v & 0xffff, o); }
function u32(b, o, v) { b.writeUInt32LE(v >>> 0, o); }

function cadenaAnsi(b, off, s) {
  Buffer.from(s, "ascii").copy(b, off);
}

function cadenaAncho(b, off, s) {
  // MessageBoxW espera UTF-16LE. Los caracteres fuera de BMP se recortan para
  // mantener la plantilla dentro del tamaño fijo del bloque.
  const limpio = Array.from(String(s)).slice(0, MAX_MENSAJE).join("");
  let p = off;
  for (const ch of limpio) {
    const cp = ch.codePointAt(0);
    if (cp > 0xffff) break;
    b.writeUInt16LE(cp, p);
    p += 2;
  }
  b.writeUInt16LE(0, p);
}

function cabeceras() {
  const b = Buffer.alloc(0x400);

  b.write("MZ", 0, "ascii");
  u16(b, 0x3c, 0x80);
  cadenaAnsi(b, 0x40, "Este programa abre una ventana.");

  u32(b, 0x80, 0x00004550); // PE\0\0
  // COFF
  u16(b, 0x84, 0x014c);  // i386
  u16(b, 0x86, 2);       // dos secciones
  u16(b, 0x94, 0x00e0);  // tamaño del optional header
  u16(b, 0x96, 0x0102);  // EXECUTABLE_IMAGE | 32BIT_MACHINE

  const o = 0x98; // optional header PE32
  u16(b, o + 0, 0x010b);
  u32(b, o + 4, 0x200);           // SizeOfCode
  u32(b, o + 8, 0x200);           // SizeOfInitializedData
  u32(b, o + 16, RVA_TEXTO);      // AddressOfEntryPoint
  u32(b, o + 20, RVA_TEXTO);      // BaseOfCode
  u32(b, o + 24, RVA_IDATA);      // BaseOfData
  u32(b, o + 28, IMAGE_BASE);
  u32(b, o + 32, 0x1000);         // SectionAlignment
  u32(b, o + 36, 0x200);          // FileAlignment
  u16(b, o + 40, 4);              // OS major
  u16(b, o + 48, 4);              // subsystem major
  u32(b, o + 56, 0x4000);         // SizeOfImage
  u32(b, o + 60, 0x400);          // SizeOfHeaders
  u16(b, o + 68, 2);              // SUBSYSTEM_WINDOWS_GUI
  u32(b, o + 72, 0x100000);       // stack reserve
  u32(b, o + 76, 0x1000);         // stack commit
  u32(b, o + 80, 0x100000);       // heap reserve
  u32(b, o + 84, 0x1000);         // heap commit
  u32(b, o + 92, 16);             // NumberOfRvaAndSizes
  u32(b, o + 96 + 8, RVA_IDATA);  // data directory 1: import table
  u32(b, o + 96 + 12, 60);
  u32(b, o + 96 + 12 * 8, RVA_IAT_USER32); // data directory 12: IAT
  u32(b, o + 96 + 12 * 8 + 4, 16);

  const s1 = 0x178;
  cadenaAnsi(b, s1, ".text");
  u32(b, s1 + 8, 0x200);
  u32(b, s1 + 12, RVA_TEXTO);
  u32(b, s1 + 16, 0x200);
  u32(b, s1 + 20, 0x400);
  u32(b, s1 + 36, 0x60000020); // CODE | EXECUTE | READ

  const s2 = s1 + 40;
  cadenaAnsi(b, s2, ".idata");
  u32(b, s2 + 8, 0x200);
  u32(b, s2 + 12, RVA_IDATA);
  u32(b, s2 + 16, 0x200);
  u32(b, s2 + 20, 0x600);
  u32(b, s2 + 36, 0xc0000040); // INITIALIZED_DATA | READ | WRITE

  return b;
}

function seccionTexto() {
  const b = Buffer.alloc(0x200);
  let p = 0;
  b[p++] = 0x6a; b[p++] = 0x00;                       // push 0 (MB_OK)
  b[p++] = 0x68; u32(b, p, IMAGE_BASE + RVA_TITULO); p += 4; // push título
  b[p++] = 0x68; u32(b, p, IMAGE_BASE + RVA_MENSAJE); p += 4; // push mensaje
  b[p++] = 0x6a; b[p++] = 0x00;                       // push 0 (hWnd)
  b[p++] = 0xff; b[p++] = 0x15; u32(b, p, IMAGE_BASE + RVA_IAT_USER32); p += 4; // call MessageBoxW
  b[p++] = 0x6a; b[p++] = 0x00;                       // push 0 (código de salida)
  b[p++] = 0xff; b[p++] = 0x15; u32(b, p, IMAGE_BASE + RVA_IAT_KERNEL32); p += 4; // call ExitProcess
  return b;
}

function seccionImportaciones(titulo, mensaje) {
  const b = Buffer.alloc(0x200);

  // IMAGE_IMPORT_DESCRIPTOR user32.dll
  u32(b, 0x000, RVA_ILT_USER32);
  u32(b, 0x00c, RVA_NOMBRE_USER32);
  u32(b, 0x010, RVA_IAT_USER32);
  // IMAGE_IMPORT_DESCRIPTOR kernel32.dll
  u32(b, 0x014, RVA_ILT_KERNEL32);
  u32(b, 0x020, RVA_NOMBRE_KERNEL32);
  u32(b, 0x024, RVA_IAT_KERNEL32);
  // el tercer descriptor queda en ceros = fin de la tabla

  // Lookup tables y IAT
  u32(b, 0x040, RVA_MSGBOXW);
  u32(b, 0x050, RVA_EXITPROCESS);
  u32(b, 0x060, RVA_MSGBOXW);
  u32(b, 0x068, RVA_EXITPROCESS);

  cadenaAnsi(b, 0x080, "user32.dll");
  cadenaAnsi(b, 0x090, "kernel32.dll");

  u16(b, 0x0a0, 0);
  cadenaAnsi(b, 0x0a2, "MessageBoxW");
  u16(b, 0x0c0, 0);
  cadenaAnsi(b, 0x0c2, "ExitProcess");

  cadenaAncho(b, 0x100, String(titulo || "Flota ORION").slice(0, MAX_TITULO));
  cadenaAncho(b, 0x180, String(mensaje || "Hello World").slice(0, MAX_MENSAJE));

  return b;
}

/**
 * Escribe un .exe válido de Windows que muestra una ventana de mensaje.
 * @param {string} ruta ruta absoluta o relativa permitida
 * @param {string} mensaje texto que aparece en la ventana
 * @param {string} titulo título de la ventana
 * @returns {{bytes:number, mensaje:string, titulo:string}}
 */
function crearExeMensaje(ruta, mensaje, titulo) {
  const texto = String(mensaje ?? "").trim() || "Hello World";
  const cabecera = String(titulo ?? "").trim() || "Flota ORION";
  const buf = Buffer.concat([cabeceras(), seccionTexto(), seccionImportaciones(cabecera, texto)], 0x800);
  fs.writeFileSync(ruta, buf);
  return { bytes: buf.length, mensaje: texto, titulo: cabecera };
}

module.exports = { crearExeMensaje, MAX_MENSAJE, MAX_TITULO };
