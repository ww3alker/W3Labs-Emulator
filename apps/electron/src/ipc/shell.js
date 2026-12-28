'use strict';
/**
 * Abertura de pastas de dados e de URLs externas, com validação:
 * - openDataFolder(sub): `sub` precisa ser uma das subpastas conhecidas
 *   (BIOS, ROMs, Saves, States, Shaders, Cheats, Patches, Logs, Emuladores) ou vazio
 *   (raiz). Nada de caminho arbitrário vindo do renderer.
 * - openExternal(url): só http/https.
 */
const path = require('node:path');
const { DATA_SUBFOLDERS, ensureDataFolders, getDataPaths } = require('./paths');

function registerShellHandlers({ ipcMain, shell, app }) {
  ipcMain.handle('w3:open-data-folder', async (_event, sub) => {
    await ensureDataFolders(app);
    const { root } = getDataPaths(app);
    let target = root;
    if (sub !== undefined && sub !== null && sub !== '') {
      const match = DATA_SUBFOLDERS.find(
        (name) => name.toLowerCase() === String(sub).toLowerCase(),
      );
      if (!match) throw new Error(`openDataFolder: subpasta desconhecida: ${sub}`);
      target = path.join(root, match);
    }
    const error = await shell.openPath(target);
    if (error) throw new Error(`openDataFolder: ${error}`);
    return target;
  });

  ipcMain.handle('w3:open-external', async (_event, url) => {
    let parsed;
    try {
      parsed = new URL(String(url));
    } catch {
      throw new Error('openExternal: URL inválida.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('openExternal: só URLs http/https são permitidas.');
    }
    await shell.openExternal(parsed.toString());
    return true;
  });
}

module.exports = { registerShellHandlers };
