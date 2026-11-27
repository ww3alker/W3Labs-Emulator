const { contextBridge, ipcRenderer } = require("electron");

const api = {
  getAppInfo: () => ipcRenderer.invoke("app:info"),
  getBackendLogs: () => ipcRenderer.invoke("backend:logs"),
  subscribeBackendLogs: (callback) => {
    const listener = (_event, message) => callback(message);
    ipcRenderer.on("backend:log", listener);
    ipcRenderer.send("backend:log-subscribe");
    return () => ipcRenderer.removeListener("backend:log", listener);
  },
  minimize: () => ipcRenderer.invoke("window:minimize"),
  maximize: () => ipcRenderer.invoke("window:maximize"),
  close: () => ipcRenderer.invoke("window:close"),
  toggleFullscreen: () => ipcRenderer.invoke("window:fullscreen"),
  showQuickMenu: () => ipcRenderer.invoke("window:quick-menu", true),
  hideQuickMenu: () => ipcRenderer.invoke("window:quick-menu", false),
  selectFolder: () => ipcRenderer.invoke("dialog:select-folder"),
  selectFile: (filters) => ipcRenderer.invoke("dialog:select-file", filters),
  openExternal: (url) => ipcRenderer.invoke("shell:open-external", url),
  backendUrl: process.env.W3LABS_BACKEND_URL || `http://127.0.0.1:${process.env.W3LABS_PORT || 8765}`,
  isElectron: true,
};

contextBridge.exposeInMainWorld("w3labs", api);
