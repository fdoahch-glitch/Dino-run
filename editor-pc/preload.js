/* Puente entre las páginas (inicio y juego) y el programa. En el juego queda como window.drPC. */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('drPC', {
  version: 1,
  config: () => ipcRenderer.invoke('config'),
  guardarToken: datos => ipcRenderer.invoke('guardarToken', datos),
  sincronizar: () => ipcRenderer.invoke('sincronizar'),
  abrirJuego: () => ipcRenderer.invoke('abrirJuego'),
  publicar: (paquete, nota) => ipcRenderer.invoke('publicar', paquete, nota),
  abrir: url => ipcRenderer.invoke('abrir', url),
  alProgreso: f => ipcRenderer.on('progreso', (e, d) => f(d))
});
