'use strict';
/**
 * Registro central dos handlers IPC do W3Labs-EmulAI.
 * Superfície exposta ao renderer (via preload/contextBridge):
 *   getDataPaths, ensureDataFolders, openDataFolder, pickBiosFiles,
 *   pickRomFiles, pickFolder, hashFile, listFolder, readRegistry,
 *   writeRegistry, openExternal, onMenuAction, emulators, ai
 *   (UnoRouter: status/setKey/clearKey/setModel/test/chat+chunks/cancel;
 *   a chave nunca volta ao renderer)
 *   (list/check/install+progresso/cancel/remove/open/folder).
 * Nenhum fs/shell genérico é exposto.
 */
const path = require('node:path');
const { ensureDataFolders, getDataPaths } = require('./paths');
const { registerDialogHandlers } = require('./dialogs');
const { registerFileHandlers } = require('./files');
const { registerRegistryHandlers } = require('./registry');
const { registerShellHandlers } = require('./shell');
const { registerEmulatorHandlers } = require('./emulators');
const { registerAiHandlers } = require('./ai');
const { registerWikiHandlers } = require('./wiki');

function registerIpc({ ipcMain, dialog, shell, app, getWindow, net, safeStorage }) {
  // Pastas que o usuário escolheu em diálogos nativos nesta sessão
  // (allowlist para listFolder fora das pastas de dados).
  const allowedFolders = new Set();
  const allowFolder = (folder) => {
    if (typeof folder === 'string' && folder) {
      allowedFolders.add(path.resolve(folder));
    }
  };
  const isFolderAllowed = (folder) => {
    const resolved = path.resolve(folder);
    for (const allowed of allowedFolders) {
      if (resolved === allowed || resolved.startsWith(allowed + path.sep)) {
        return true;
      }
    }
    return false;
  };

  ipcMain.handle('w3:get-data-paths', () => getDataPaths(app));
  ipcMain.handle('w3:ensure-data-folders', () => ensureDataFolders(app));

  registerDialogHandlers({ ipcMain, dialog, app, getWindow, allowFolder });
  registerFileHandlers({ ipcMain, app, isFolderAllowed });
  registerRegistryHandlers({ ipcMain, app });
  registerShellHandlers({ ipcMain, shell, app });
  registerEmulatorHandlers({ ipcMain, shell, app, getWindow, net });
  registerAiHandlers({ ipcMain, app, safeStorage, net });
  registerWikiHandlers({ ipcMain, net });
}

module.exports = { registerIpc };
