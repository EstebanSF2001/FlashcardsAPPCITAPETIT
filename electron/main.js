import { app, BrowserWindow } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = !app.isPackaged;

function resolveHtmlFile() {
  return path.join(__dirname, "../web-build/index.html");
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
