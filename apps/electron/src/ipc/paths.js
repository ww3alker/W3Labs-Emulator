'use strict';
/**
 * Pastas de dados do W3Labs-EmulAI (Electron).
 *
 * Raiz: <userData>/data — no Windows, %APPDATA%\W3Labs-EmulAI\data\
 * (ex.: C:\Users\SeuNome\AppData\Roaming\W3Labs-EmulAI\data\).
 * No Linux: ~/.config/W3Labs-EmulAI/data/. No macOS:
 * ~/Library/Application Support/W3Labs-EmulAI/data/.
 *
 * Subpastas criadas por ensureDataFolders():
 *   BIOS, ROMs, Saves, States, Shaders, Cheats, Patches, Logs, Emuladores
 * O registry JSON fica em <userData>/registry.json (fora de data/,
 * para sobreviver a uma eventual limpeza das pastas de conteúdo).
 */
const fs = require('node:fs');
const path = require('node:path');

const DATA_SUBFOLDERS = [
  'BIOS',
  'ROMs',
  'Saves',
  'States',
  'Shaders',
  'Cheats',
  'Patches',
  'Logs',
  'Emuladores',
];

function getDataPaths(app) {
  const userData = app.getPath('userData');
  const root = path.join(userData, 'data');
  const paths = { userData, root, registry: path.join(userData, 'registry.json') };
  for (const name of DATA_SUBFOLDERS) {
    paths[name.toLowerCase()] = path.join(root, name);
  }
  return paths;
}

async function ensureDataFolders(app) {
  const paths = getDataPaths(app);
  for (const name of DATA_SUBFOLDERS) {
    await fs.promises.mkdir(path.join(paths.root, name), { recursive: true });
  }
  return paths;
}

/** True se `target` é a raiz de dados ou está dentro dela. */
function isInsideDataRoot(app, target) {
  if (typeof target !== 'string' || !target) return false;
  const root = path.resolve(getDataPaths(app).root);
  const resolved = path.resolve(target);
  return resolved === root || resolved.startsWith(root + path.sep);
}

module.exports = { DATA_SUBFOLDERS, getDataPaths, ensureDataFolders, isInsideDataRoot };
