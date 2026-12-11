# COMANDANTE ORION — asistente residente

Burbuja flotante que vive en el escritorio, sobre todas las ventanas.
Se invoca en cualquier momento y envía misiones a la Base Aurora.

## Uso rápido

| Acción | Cómo |
|---|---|
| Invocar el panel | **Ctrl + Alt + O** (o clic en la burbuja) |
| Escribir misión | Escribe y pulsa **Enter** |
| Dictar misión | Botón micrófono o **Ctrl + M** |
| Ver avance | El panel muestra fase, agentes asignados e informe en vivo |
| Ocultar / cerrar | Botón `–` / `×` o **Escape** |
| Activar / desactivar | Chip `ACTIVO` en el pie, o clic derecho en la bandeja → Activar/Desactivar |
| Arrancar con Windows | Chip `AUTO` en el pie, o bandeja → "Arrancar con Windows" |
| Abrir Base Aurora | Chip `BASE AURORA` o bandeja → "Abrir Base Aurora" |

## Arrancar

- Doble clic en **`COMANDANTE.bat`**.
- Si se activó "Arrancar con Windows", se inicia solo al encender el PC (sin ventana, solo la burbuja).

## Estado

- `datos/comandante.json` → si el asistente está activo.
- El historial de chat se guarda en localStorage (últimos 40 mensajes).

## Requisitos

- Base Aurora escuchando en `http://127.0.0.1:4719`. El Comandante la arranca solo si está apagada.
- Electron ya incluido en `node_modules`. Si falta: `npm install` en la carpeta `flota-orion`.

## Bandeja (clic derecho en el ícono)

- Invocar (Ctrl+Alt+O)
- Abrir Base Aurora
- Activar / Desactivar
- Arrancar con Windows (casilla)
- Salir del Comandante

## Notas

- Desactivado: la burbuja desaparece y el atajo deja de responder. El proceso sigue en la bandeja.
- El panel se cierra solo si pierde el foco; la burbuja queda visible para volver a invocarlo.
- Diagnóstico: `%TEMP%\comandante-orion.log` registra arranque y errores.
