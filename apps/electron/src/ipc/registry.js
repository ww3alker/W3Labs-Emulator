'use strict';
/**
 * Registry JSON do app em <userData>/registry.json.
 * Escrita atômica (arquivo temporário + rename no mesmo diretório).
 * Só aceita objeto JSON simples, com teto de tamanho — nada de binário
 * de BIOS/ROM aqui, só metadados (nomes, hashes, preferências).
 */
const fs = require('node:fs');
const path = require('node:path');
const { getDataPaths } = require('./paths');

const MAX_REGISTRY_BYTES = 5 * 1024 * 1024; // 5 MiB de metadados

function registerRegistryHandlers({ ipcMain, app }) {
  ipcMain.handle('w3:read-registry', async () => {
    const { registry } = getDataPaths(app);
    try {
      const raw = await fs.promises.readFile(registry, 'utf8');
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? parsed
        : {};
    } catch (err) {
      if (err && err.code === 'ENOENT') return {};
      if (err instanceof SyntaxError) return {}; // registry corrompido: recomeça vazio
      throw err;
    }
  });

  ipcMain.handle('w3:write-registry', async (_event, obj) => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      throw new Error('writeRegistry: esperado um objeto JSON.');
    }
    const json = JSON.stringify(obj, null, 2);
    if (Buffer.byteLength(json, 'utf8') > MAX_REGISTRY_BYTES) {
      throw new Error('writeRegistry: registry grande demais (máx. 5 MiB).');
    }
    const { registry } = getDataPaths(app);
    await fs.promises.mkdir(path.dirname(registry), { recursive: true });
    const tmp = `${registry}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmp, json, 'utf8');
    await fs.promises.rename(tmp, registry); // atômico no mesmo volume
    return true;
  });
}

module.exports = { registerRegistryHandlers };
