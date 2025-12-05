import { app, BrowserWindow, ipcMain } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = !app.isPackaged;

function resolveHtmlFile() {
  return path.join(__dirname, "../web-build/index.html");
}

function getAudioDir() {
  const userData = app.getPath("userData");
  const audioDir = path.join(userData, "card-audios");
  if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir, { recursive: true });
  }
  return audioDir;
}

function getAudioPathForCard(cardId) {
  const audioDir = getAudioDir();
  return path.join(audioDir, `${cardId}.webm`);
}

function getImagesBaseDir() {
  const userData = app.getPath("userData");
  const imagesDir = path.join(userData, "card-images");
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }
  return imagesDir;
}

function getImagesDirForCard(cardId) {
  const base = getImagesBaseDir();
  const cardDir = path.join(base, cardId);
  if (!fs.existsSync(cardDir)) {
    fs.mkdirSync(cardDir, { recursive: true });
  }
  return cardDir;
}

function getMimeTypeForImage(fileName) {
  const ext = (path.extname(fileName) || "").toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  if (ext === ".gif") return "image/gif";
  if (ext === ".webp") return "image/webp";
  if (ext === ".bmp") return "image/bmp";
  if (ext === ".svg") return "image/svg+xml";
  return "application/octet-stream";
}

function getIconPath() {
  const fileName = process.platform === "win32" ? "icon-conejo.ico" : "icon-conejo.png";
  return path.join(__dirname, "../public", fileName);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: "#0f172a",
    show: false,
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.once("ready-to-show", () => win.show());

  if (isDev) {
    const devServerURL =
      process.env.VITE_DEV_SERVER_URL ||
      process.env.ELECTRON_START_URL ||
      "http://localhost:5173";
    win.loadURL(devServerURL);
    win.webContents.openDevTools({ mode: "detach" });
  } else {
    win.loadFile(resolveHtmlFile());
  }
}

ipcMain.handle("cartadato:save-audio", async (_event, { cardId, audioBuffer }) => {
  try {
    if (!cardId || !audioBuffer) {
      throw new Error("cardId o audioBuffer faltante");
    }

    const buffer = Buffer.isBuffer(audioBuffer) ? audioBuffer : Buffer.from(new Uint8Array(audioBuffer));
    const targetPath = getAudioPathForCard(cardId);
    await fs.promises.writeFile(targetPath, buffer);
    return { ok: true };
  } catch (err) {
    console.error("Error guardando audio de CartaDato:", err);
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle("cartadato:get-audio-path", async (_event, cardId) => {
  try {
    if (!cardId) return { ok: false, error: "cardId faltante" };
    const targetPath = getAudioPathForCard(cardId);
    if (!fs.existsSync(targetPath)) {
      return { ok: true, hasAudio: false, fileUrl: null };
    }
    const fileUrl = `file://${targetPath.replace(/\\/g, "/")}`;
    return { ok: true, hasAudio: true, fileUrl };
  } catch (err) {
    console.error("Error obteniendo audio de CartaDato:", err);
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle("cartadato:read-audio-buffer", async (_event, cardId) => {
  try {
    if (!cardId) return { ok: false, error: "cardId faltante" };
    const targetPath = getAudioPathForCard(cardId);
    if (!fs.existsSync(targetPath)) {
      return { ok: true, hasAudio: false };
    }
    const data = await fs.promises.readFile(targetPath);
    return { ok: true, hasAudio: true, base64: data.toString("base64") };
  } catch (err) {
    console.error("Error leyendo audio de CartaDato:", err);
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle("cartadato:save-image", async (_event, { cardId, fileName, imageBuffer }) => {
  try {
    if (!cardId || !imageBuffer) {
      throw new Error("cardId o imageBuffer faltante");
    }

    const buffer = Buffer.isBuffer(imageBuffer) ? imageBuffer : Buffer.from(new Uint8Array(imageBuffer));
    const cardDir = getImagesDirForCard(cardId);
    const ext = fileName && path.extname(fileName) ? path.extname(fileName) : ".png";
    const baseName = fileName && path.basename(fileName, ext) ? path.basename(fileName, ext) : "img";
    const uniqueName = `${baseName}-${Date.now()}${ext}`;
    const targetPath = path.join(cardDir, uniqueName);

    await fs.promises.writeFile(targetPath, buffer);
    const fileUrl = `file://${targetPath.replace(/\\/g, "/")}`;
    return { ok: true, fileUrl };
  } catch (err) {
    console.error("Error guardando imagen de CartaDato:", err);
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle("cartadato:get-images", async (_event, cardId) => {
  try {
    if (!cardId) return { ok: false, error: "cardId faltante" };
    const cardDir = getImagesDirForCard(cardId);
    if (!fs.existsSync(cardDir)) {
      return { ok: true, images: [] };
    }
    const files = await fs.promises.readdir(cardDir);
    const images = [];
    for (const file of files) {
      const fullPath = path.join(cardDir, file);
      const fileUrl = `file://${fullPath.replace(/\\/g, "/")}`;
      try {
        const buffer = await fs.promises.readFile(fullPath);
        const mime = getMimeTypeForImage(file);
        const base64 = buffer.toString("base64");
        const dataUrl = `data:${mime};base64,${base64}`;
        images.push({ fileName: file, fileUrl, dataUrl });
      } catch {
        images.push({ fileName: file, fileUrl });
      }
    }
    return { ok: true, images };
  } catch (err) {
    console.error("Error obteniendo imágenes de CartaDato:", err);
    return { ok: false, error: err.message || String(err) };
  }
});

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
