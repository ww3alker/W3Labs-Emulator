'use strict';
/**
 * Diálogos nativos de seleção (BIOS, ROMs, pasta).
 * Retornam apenas caminhos escolhidos pelo usuário; nenhum conteúdo
 * de arquivo atravessa o IPC aqui (hash/listagem são handlers próprios).
 */
const { getDataPaths } = require('./paths');

const BIOS_EXTENSIONS = ['bin', 'rom', 'bios', 'img', 'fw', 'keys'];
// Extensões de ROM/disco usadas pela interface (apps/desktop-web).
const ROM_EXTENSIONS = [
  'nes', 'smc', 'sfc', 'gb', 'gbc', 'gba', 'n64', 'z64', 'v64', 'nds', '3ds',
  'md', 'gen', 'smd', '32x', 'gg', 'sms', 'pce', 'a26', 'a52', 'a78', 'lnx',
  'ws', 'wsc', 'ngp', 'ngc', 'iso', 'cue', 'chd', 'wbfs', 'rvz', 'gcm', 'gcz',
  'pbp', 'cso', 'nsp', 'xci', 'wad', 'zip', '7z',
];

function registerDialogHandlers({ ipcMain, dialog, app, getWindow, allowFolder }) {
  const parent = () => {
    const win = getWindow && getWindow();
    return win && !win.isDestroyed() ? win : undefined;
  };

  async function pickFiles({ title, defaultPath, extensions, filterName }) {
    const result = await dialog.showOpenDialog(parent(), {
      title,
      defaultPath,
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: filterName, extensions },
        { name: 'Todos os arquivos', extensions: ['*'] },
      ],
    });
    if (result.canceled) return [];
    // Pastas dos arquivos escolhidos entram na allowlist de listagem,
    // para o renderer poder listar onde o usuário acabou de apontar.
    if (allowFolder) {
      const path = require('node:path');
      for (const file of result.filePaths) allowFolder(path.dirname(file));
    }
    return result.filePaths;
  }

  ipcMain.handle('w3:pick-bios-files', () =>
    pickFiles({
      title: 'Importar BIOS (BYOB — arquivos do seu próprio console)',
      defaultPath: getDataPaths(app).bios,
      extensions: BIOS_EXTENSIONS,
      filterName: 'Arquivos de BIOS/firmware',
    }),
  );

  ipcMain.handle('w3:pick-rom-files', () =>
    pickFiles({
      title: 'Importar jogos (dumps dos seus próprios jogos)',
      defaultPath: getDataPaths(app).roms,
      extensions: ROM_EXTENSIONS,
      filterName: 'ROMs e imagens de disco',
    }),
  );

  ipcMain.handle('w3:pick-folder', async () => {
    const result = await dialog.showOpenDialog(parent(), {
      title: 'Escolher pasta',
      defaultPath: getDataPaths(app).root,
      properties: ['openDirectory', 'createDirectory'],
    });
    if (result.canceled || !result.filePaths.length) return null;
    const folder = result.filePaths[0];
    if (allowFolder) allowFolder(folder);
    return folder;
  });
}

module.exports = { registerDialogHandlers, BIOS_EXTENSIONS, ROM_EXTENSIONS };
