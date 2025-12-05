// Usa CommonJS en preload porque Electron lo carga como script normal.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("appInfo", {
  version: process.versions.electron,
});

contextBridge.exposeInMainWorld("cartadatoAudio", {
  saveAudioForCard: async (cardId, arrayBuffer) => {
    return await ipcRenderer.invoke("cartadato:save-audio", {
      cardId,
      audioBuffer: arrayBuffer,
    });
  },
  getAudioPathForCard: async (cardId) => {
    return await ipcRenderer.invoke("cartadato:get-audio-path", cardId);
  },
  getAudioBufferForCard: async (cardId) => {
    return await ipcRenderer.invoke("cartadato:read-audio-buffer", cardId);
  },
});

contextBridge.exposeInMainWorld("cartadatoMedia", {
  saveImageForCard: async (cardId, fileName, arrayBuffer) => {
    return await ipcRenderer.invoke("cartadato:save-image", {
      cardId,
      fileName,
      imageBuffer: arrayBuffer,
    });
  },
  getImagesForCard: async (cardId) => {
    return await ipcRenderer.invoke("cartadato:get-images", cardId);
  },
});
