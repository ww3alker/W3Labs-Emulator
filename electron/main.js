const { app, BrowserWindow, dialog, ipcMain, shell } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const { WindowManager } = require("./windowManager");

const projectRoot = path.resolve(__dirname, "..");
const backendDirectory = path.join(projectRoot, "backend");
const frontendDirectory = path.join(projectRoot, "frontend", "dist");
const isDevelopment = process.env.W3LABS_DEV_MODE === "1";
const port = Number(process.env.W3LABS_PORT || 8765);
const backendUrl = process.env.W3LABS_BACKEND_URL || `http://127.0.0.1:${port}`;
const backendLogs = [];
let backendProcess = null;
let windowManager = null;
let shuttingDown = false;

function dataDirectory() {
  if (process.env.W3LABS_DATA_DIR) {
    return path.resolve(process.env.W3LABS_DATA_DIR);
  }
  return app.isPackaged ? app.getPath("userData") : projectRoot;
}

function pythonExecutable() {
  if (process.env.W3LABS_PYTHON) {
    return process.env.W3LABS_PYTHON;
  }
  const virtualEnvironment = path.join(
    backendDirectory,
    ".venv",
    process.platform === "win32" ? "Scripts/python.exe" : "bin/python"
  );
  if (fs.existsSync(virtualEnvironment)) {
    return virtualEnvironment;
  }
  return process.platform === "win32" ? "python" : "python3";
}

function recordBackendLog(line) {
  const message = line.trim();
  if (!message) return;
  backendLogs.push(message);
  if (backendLogs.length > 250) backendLogs.shift();
  for (const window of BrowserWindow.getAllWindows()) {
    window.webContents.send("backend:log", message);
  }
}

async function waitForBackend(timeout = 45000) {
  const startedAt = Date.now();
  let lastError = null;
  while (Date.now() - startedAt < timeout) {
    try {
      const response = await fetch(`${backendUrl}/api/health`, { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  throw new Error(`O backend não respondeu em ${backendUrl}. ${lastError?.message || ""}`);
}

function bundledBackend() {
  const filename = process.platform === "win32" ? "w3labs-backend.exe" : "w3labs-backend";
  const candidate = app.isPackaged
    ? path.join(process.resourcesPath, "backend", filename)
    : path.join(backendDirectory, "dist", filename);
  return fs.existsSync(candidate) ? candidate : null;
}

async function startBackend() {
  if (process.env.W3LABS_BACKEND_EXTERNAL === "1") {
    await waitForBackend();
    return;
  }
  const bundled = bundledBackend();
  const executable = bundled || pythonExecutable();
  const argumentsList = bundled
    ? ["--host", "127.0.0.1", "--port", String(port), "--log-level", "info"]
    : ["-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", String(port), "--log-level", "info"];
  backendProcess = spawn(
    executable,
    argumentsList,
    {
      cwd: bundled ? path.dirname(executable) : backendDirectory,
      env: { ...process.env, W3LABS_DATA_DIR: dataDirectory(), W3LABS_PORT: String(port) },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  backendProcess.stdout.on("data", (chunk) => String(chunk).split(/\r?\n/).forEach(recordBackendLog));
  backendProcess.stderr.on("data", (chunk) => String(chunk).split(/\r?\n/).forEach(recordBackendLog));
  backendProcess.on("error", (error) => recordBackendLog(`Falha ao iniciar o backend: ${error.message}`));
  backendProcess.on("exit", (code, signal) => {
    backendProcess = null;
    if (!shuttingDown) {
      recordBackendLog(`Backend encerrado inesperadamente (${signal || code}).`);
    }
  });
  await waitForBackend();
}

function registerIpc() {
  ipcMain.handle("app:info", () => ({
    version: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
    backendUrl,
    dataDirectory: dataDirectory(),
    development: isDevelopment,
  }));

  ipcMain.handle("window:minimize", (event) => BrowserWindow.fromWebContents(event.sender)?.minimize());
  ipcMain.handle("window:maximize", (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return false;
    if (window.isMaximized()) window.unmaximize();
    else window.maximize();
    return window.isMaximized();
  });
  ipcMain.handle("window:close", (event) => BrowserWindow.fromWebContents(event.sender)?.close());
  ipcMain.handle("window:fullscreen", (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return false;
    window.setFullScreen(!window.isFullScreen());
    return window.isFullScreen();
  });
  ipcMain.handle("window:quick-menu", (_event, visible) => {
    if (visible) windowManager.showQuickMenu();
    else windowManager.hideQuickMenu();
    return visible;
  });
  ipcMain.handle("dialog:select-folder", async (event) => {
    const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
      title: "Selecionar pasta",
      properties: ["openDirectory"],
    });
    return result.canceled ? null : result.filePaths[0];
  });
  ipcMain.handle("dialog:select-file", async (event, filters = []) => {
    const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
      title: "Selecionar arquivo",
      properties: ["openFile"],
      filters,
    });
    return result.canceled ? null : result.filePaths[0];
  });
  ipcMain.handle("shell:open-external", async (_event, url) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
      await shell.openExternal(parsed.toString());
      return true;
    } catch {
      return false;
    }
  });
  ipcMain.handle("backend:logs", () => [...backendLogs]);
  ipcMain.on("backend:log-subscribe", (event) => {
    event.sender.send("backend:logs", [...backendLogs]);
  });
}

function configureSecurity() {
  app.on("web-contents-created", (_event, contents) => {
    contents.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
      return { action: "deny" };
    });
    contents.on("will-navigate", (event, url) => {
      const allowedDevelopment = isDevelopment && /^http:\/\/(127\.0\.0\.1|localhost):5173\//.test(url);
      const allowedFile = url.startsWith(pathToFileURL(frontendDirectory).toString());
      if (!allowedDevelopment && !allowedFile) event.preventDefault();
    });
  });
}

async function bootstrap() {
  const hasLock = app.requestSingleInstanceLock();
  if (!hasLock) {
    app.quit();
    return;
  }
  app.on("second-instance", () => windowManager?.focusMain());
  app.setAppUserModelId("dev.w3labs.emulator");
  configureSecurity();
  registerIpc();
  await startBackend();
  windowManager = new WindowManager({ frontendDirectory, isDevelopment, backendUrl });
  windowManager.createMain();
  windowManager.registerShortcuts();
}

app.whenReady().then(bootstrap).catch((error) => {
  dialog.showErrorBox("W3Labs-Emulator", error.message);
  app.exit(1);
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) windowManager?.createMain();
});

app.on("before-quit", async (event) => {
  if (shuttingDown) return;
  event.preventDefault();
  shuttingDown = true;
  windowManager?.destroy();
  if (backendProcess && backendProcess.exitCode === null) {
    await new Promise((resolve) => {
      const timeout = setTimeout(() => {
        backendProcess?.kill();
        resolve();
      }, 5000);
      backendProcess.once("exit", () => {
        clearTimeout(timeout);
        resolve();
      });
      backendProcess.kill();
    });
  }
  app.exit(0);
});
