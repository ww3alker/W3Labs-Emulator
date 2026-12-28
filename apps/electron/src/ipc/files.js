'use strict';
/**
 * Hash (MD5 + SHA-256 em streaming) e listagem rasa de pasta.
 * Sem exposição de fs genérico: hash só de arquivo existente e regular;
 * listagem só dentro das pastas de dados ou de pasta que o usuário
 * escolheu num diálogo nativo nesta sessão (allowlist).
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { isInsideDataRoot } = require('./paths');

const MAX_HASH_BYTES = 64 * 1024 * 1024 * 1024; // sanidade: 64 GiB
const MAX_LIST_ENTRIES = 5000;

function registerFileHandlers({ ipcMain, app, isFolderAllowed }) {
  ipcMain.handle('w3:hash-file', async (_event, filePath) => {
    if (typeof filePath !== 'string' || !filePath) {
      throw new Error('hashFile: caminho inválido.');
    }
    const resolved = path.resolve(filePath);
    const stat = await fs.promises.stat(resolved); // lança se não existir
    if (!stat.isFile()) throw new Error('hashFile: não é um arquivo regular.');
    if (stat.size > MAX_HASH_BYTES) throw new Error('hashFile: arquivo grande demais.');

    const md5 = crypto.createHash('md5');
    const sha256 = crypto.createHash('sha256');
    await new Promise((resolve, reject) => {
      const stream = fs.createReadStream(resolved);
      stream.on('data', (chunk) => {
        md5.update(chunk);
        sha256.update(chunk);
      });
      stream.on('error', reject);
      stream.on('end', resolve);
    });

    return {
      path: resolved,
      name: path.basename(resolved),
      size: stat.size,
      md5: md5.digest('hex'),
      sha256: sha256.digest('hex'),
    };
  });

  ipcMain.handle('w3:list-folder', async (_event, folderPath) => {
    if (typeof folderPath !== 'string' || !folderPath) {
      throw new Error('listFolder: caminho inválido.');
    }
    const resolved = path.resolve(folderPath);
    const allowed =
      isInsideDataRoot(app, resolved) ||
      (isFolderAllowed && isFolderAllowed(resolved));
    if (!allowed) {
      throw new Error(
        'listFolder: pasta fora das pastas de dados e não escolhida num diálogo.',
      );
    }
    const entries = await fs.promises.readdir(resolved, { withFileTypes: true });
    const out = [];
    for (const entry of entries.slice(0, MAX_LIST_ENTRIES)) {
      const full = path.join(resolved, entry.name);
      let size = null;
      let modifiedAt = null;
      try {
        const stat = await fs.promises.stat(full);
        size = entry.isFile() ? stat.size : null;
        modifiedAt = stat.mtime.toISOString();
      } catch {
        /* entrada ilegível: mantém nome/tipo, sem tamanho */
      }
      out.push({
        name: entry.name,
        path: full,
        isDirectory: entry.isDirectory(),
        extension: entry.isFile()
          ? path.extname(entry.name).replace(/^\./, '').toLowerCase()
          : '',
        size,
        modifiedAt,
      });
    }
    out.sort((a, b) =>
      a.isDirectory === b.isDirectory
        ? a.name.localeCompare(b.name, 'pt-BR')
        : a.isDirectory
          ? -1
          : 1,
    );
    return out;
  });
}

module.exports = { registerFileHandlers };
