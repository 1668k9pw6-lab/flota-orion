// Puente seguro entre la burbuja y el sistema. Nada de nodeIntegration.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("CMD", {
  estado: () => ipcRenderer.invoke("cmd:estado"),
  panel: (abierto) => ipcRenderer.invoke("cmd:panel", abierto),
  activar: (v) => ipcRenderer.invoke("cmd:activar", v),
  arranque: (v) => ipcRenderer.invoke("cmd:arranque", v),
  mision: (texto) => ipcRenderer.invoke("cmd:mision", texto),
  abrirBase: () => ipcRenderer.invoke("cmd:abrir-base"),
  ocultar: () => ipcRenderer.invoke("cmd:ocultar"),
  salir: () => ipcRenderer.invoke("cmd:salir"),
  alEvento: (fn) => ipcRenderer.on("cmd:evento", (_e, ev) => fn(ev)),
});
