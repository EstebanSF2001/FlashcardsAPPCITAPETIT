// Usa CommonJS aquí porque Electron carga el preload como script normal,
// y así evitamos el error "Cannot use import statement outside a module".
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("appInfo", {
  version: process.versions.electron,
});
