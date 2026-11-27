const { BrowserWindow, globalShortcut, screen } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

class WindowManager {
  constructor({ frontendDirectory, isDevelopment, backendUrl }) {
    this.frontendDirectory = frontendDirectory;
    this.isDevelopment = isDevelopment;
    this.backendUrl = backendUrl;
    this.mainWindow = null;
    this.overlayWindow = null;
  }

  webPreferences() {
    return {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      webSecurity: true,
    };
  }

  pageUrl(route = "") {
    if (this.isDevelopment) {
      return `http://127.0.0.1:5173/#${route}`;
    }
    return `${pathToFileURL(path.join(this.frontendDirectory, "index.html")).toString()}#${route}`;
  }

  createMain() {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.show();
      this.mainWindow.focus();
      return this.mainWindow;
    }
    const display = screen.getPrimaryDisplay();
    const width = Math.min(1440, display.workAreaSize.width);
    const height = Math.min(920, display.workAreaSize.height);
    this.mainWindow = new BrowserWindow({
      width,
      height,
      minWidth: 960,
      minHeight: 640,
      show: false,
      backgroundColor: "#07090d",
      frame: false,
      titleBarStyle: "hidden",
      title: "W3Labs-Emulator",
      icon: path.join(this.frontendDirectory, "icon.png"),
      webPreferences: this.webPreferences(),
    });
    this.mainWindow.once("ready-to-show", () => this.mainWindow.show());
    this.mainWindow.on("closed", () => {
      this.mainWindow = null;
    });
    this.mainWindow.loadURL(this.pageUrl("/"));
    return this.mainWindow;
  }

  createOverlay() {
    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) return this.overlayWindow;
    const display = screen.getPrimaryDisplay();
    this.overlayWindow = new BrowserWindow({
      x: display.bounds.x,
      y: display.bounds.y,
      width: display.size.width,
      height: display.size.height,
      show: false,
      frame: false,
      transparent: true,
      backgroundColor: "#00000000",
      alwaysOnTop: true,
      fullscreen: true,
      kiosk: true,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      focusable: true,
      webPreferences: this.webPreferences(),
    });
    this.overlayWindow.on("closed", () => {
      this.overlayWindow = null;
    });
    this.overlayWindow.loadURL(this.pageUrl("/overlay"));
    return this.overlayWindow;
  }

  showQuickMenu() {
    const overlay = this.createOverlay();
    overlay.show();
    overlay.focus();
  }

  hideQuickMenu() {
    if (!this.overlayWindow || this.overlayWindow.isDestroyed()) return;
    this.overlayWindow.hide();
    this.mainWindow?.focus();
  }

  registerShortcuts() {
    globalShortcut.register("F1", () => {
      if (this.overlayWindow?.isVisible()) this.hideQuickMenu();
      else this.showQuickMenu();
    });
    globalShortcut.register("F11", () => this.mainWindow?.setFullScreen(!this.mainWindow.isFullScreen()));
    globalShortcut.register("Escape", () => {
      if (this.overlayWindow?.isVisible()) this.hideQuickMenu();
    });
  }

  focusMain() {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      if (this.mainWindow.isMinimized()) this.mainWindow.restore();
      this.mainWindow.show();
      this.mainWindow.focus();
    }
  }

  destroy() {
    globalShortcut.unregisterAll();
    this.overlayWindow?.destroy();
    this.mainWindow?.destroy();
  }
}

module.exports = { WindowManager };
