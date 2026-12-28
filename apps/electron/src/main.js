'use strict';
/**
 * W3Labs-EmulAI 4.0.0 "Electron 3D" — processo principal (main).
 *
 * O renderer é a interface de apps/desktop-web/index.html:
 * - desenvolvimento: ../desktop-web/index.html (relativo a apps/electron);
 * - empacotado: resources/desktop-web/index.html (extraResources do
 *   electron-builder — fora do asar para os assets relativos funcionarem).
 * Carregado via file:// com webSecurity padrão (ligado). A interface é
 * 100% local/offline; links externos abrem no navegador padrão e qualquer
 * navegação para fora do arquivo local é bloqueada.
 *
 * Segurança: contextIsolation=true, nodeIntegration=false, sandbox=true,
 * preload com contextBridge (window.w3Electron) e IPC validado em src/ipc/.
 *
 * DevTools: só com `npm run dev`, flag --dev ou ELECTRON_DEV=1.
 */
const path = require('node:path');
const { app, BrowserWindow, Menu, dialog, ipcMain, net, safeStorage, shell } = require('electron');
const { registerIpc } = require('./ipc');
const { ensureDataFolders } = require('./ipc/paths');

const IS_DEV =
  process.argv.includes('--dev') || process.env.ELECTRON_DEV === '1';

let mainWindow = null;

function rendererIndexPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'desktop-web', 'index.html');
  }
  return path.join(app.getAppPath(), '..', 'desktop-web', 'index.html');
}

function sendMenuAction(action) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('w3:menu-action', action);
  }
}

function buildMenu() {
  const template = [
    {
      label: 'Arquivo',
      submenu: [
        {
          label: 'Importar BIOS…',
          accelerator: 'CmdOrCtrl+Shift+B',
          click: () => sendMenuAction('importar-bios'),
        },
        {
          label: 'Importar ROMs…',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => sendMenuAction('importar-roms'),
        },
        { type: 'separator' },
        {
          label: 'Abrir pasta de dados',
          click: async () => {
            const paths = await ensureDataFolders(app);
            await shell.openPath(paths.root);
            sendMenuAction('abrir-pasta-dados');
          },
        },
        {
          label: 'Emuladores (PCSX2 · RPCS3 · Xenia)',
          accelerator: 'CmdOrCtrl+Shift+E',
          click: () => sendMenuAction('emuladores'),
        },
        { type: 'separator' },
        { label: 'Sair', accelerator: 'CmdOrCtrl+Q', role: 'quit' },
      ],
    },
    {
      label: 'Exibir',
      submenu: [
        { label: 'Recarregar', accelerator: 'CmdOrCtrl+R', role: 'reload' },
        { type: 'separator' },
        { label: 'Aumentar zoom', accelerator: 'CmdOrCtrl+Plus', role: 'zoomIn' },
        { label: 'Diminuir zoom', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
        { label: 'Zoom padrão', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'Tela cheia', accelerator: 'F11', role: 'togglefullscreen' },
        ...(IS_DEV
          ? [
              { type: 'separator' },
              { label: 'Ferramentas do desenvolvedor', role: 'toggleDevTools' },
            ]
          : []),
      ],
    },
    {
      label: 'Ajuda',
      submenu: [
        {
          label: 'Guia de instalação (INSTALACAO)',
          click: () => sendMenuAction('instalacao'),
        },
        { type: 'separator' },
        {
          label: 'Sobre o W3Labs-EmulAI',
          click: () => sendMenuAction('sobre'),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    autoHideMenuBar: false,
    backgroundColor: '#0b1020',
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    title: 'W3Labs-EmulAI',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      additionalArguments: [`--w3-app-version=${app.getVersion()}`],
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Links externos (target=_blank / window.open): navegador padrão,
  // nunca uma nova janela Electron sem preload/isolamento.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  // Navegação presa ao arquivo local da interface.
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });

  mainWindow.loadFile(rendererIndexPath());

  if (IS_DEV) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }
}

// Instância única: segunda abertura foca a janela existente.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    registerIpc({
      ipcMain,
      dialog,
      shell,
      app,
      getWindow: () => mainWindow,
      net,
      safeStorage,
    });
    buildMenu();
    await ensureDataFolders(app);
    createWindow();

    app.on('activate', () => {
      // macOS: recria a janela ao clicar no ícone do Dock.
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
