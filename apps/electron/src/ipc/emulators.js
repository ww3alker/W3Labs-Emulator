'use strict';
/**
 * Download automático de emuladores oficiais (PCSX2 / RPCS3 / Xenia).
 *
 * Fontes OFICIAIS apenas, resolvidas pela API pública do GitHub
 * (sem token): o asset Windows mais recente de cada release oficial.
 * Allowlist de hosts para API e download; nenhum BIOS/firmware/ROM/
 * chave é baixado — BYOB continua valendo (BIOS do PS2 e firmware do
 * PS3 são arquivos do próprio usuário; Xenia não requer BIOS).
 *
 * Pipeline: resolver latest -> baixar com progresso (bytes/%/velocidade,
 * cancelável) -> conferir tamanho + SHA-256 -> extrair ZIP/7z com o
 * 7za embutido (dependência 7zip-bin, fora do asar) numa pasta staging
 * -> localizar o .exe -> trocar pela pasta definitiva -> registrar
 * versão/data/hash em Emuladores/registry.json.
 *
 * Este módulo é Node puro (sem Electron) para poder ser testado fora
 * do app; registerEmulatorHandlers() liga o IPC.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');
const { getDataPaths, ensureDataFolders } = require('./paths');

const ALLOWED_HOSTS = new Set([
  'api.github.com',
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'pcsx2.net',
  'rpcs3.net',
  'xenia.jp',
]);

const CATALOG = [
  {
    id: 'pcsx2',
    consoleId: 'ps2',
    consoleName: 'PlayStation 2',
    name: 'PCSX2',
    folder: 'PCSX2',
    repo: 'PCSX2/pcsx2',
    // pacote portátil Windows x64 (não o instalador, não símbolos)
    assetPattern: /windows-x64-Qt\.7z$/i,
    exeCandidates: ['pcsx2-qt.exe', 'pcsx2.exe'],
    officialPage: 'https://pcsx2.net/downloads/',
    byob:
      'BYOB: o PCSX2 exige a BIOS extraída do SEU PlayStation 2 — nenhum arquivo de BIOS é baixado aqui. Importe/valide a sua na tela BIOS do EmulAI e aponte o PCSX2 para ela.',
  },
  {
    id: 'rpcs3',
    consoleId: 'ps3',
    consoleName: 'PlayStation 3',
    name: 'RPCS3',
    folder: 'RPCS3',
    repo: 'RPCS3/rpcs3-binaries-win',
    assetPattern: /_win64.*\.7z$/i,
    exeCandidates: ['rpcs3.exe'],
    officialPage: 'https://rpcs3.net/download',
    byob:
      'BYOB: o firmware do PS3 NÃO é baixado aqui. Baixe o arquivo oficial de firmware você mesmo e instale pelo próprio RPCS3 (File → Install Firmware). Jogos são dumps dos seus próprios discos/PSN.',
  },
  {
    id: 'xenia',
    consoleId: 'xbox360',
    consoleName: 'Xbox 360',
    name: 'Xenia',
    folder: 'Xenia',
    repo: 'xenia-project/release-builds-windows',
    assetPattern: /^xenia_master\.zip$/i,
    exeCandidates: ['xenia.exe'],
    officialPage: 'https://xenia.jp/download/',
    byob:
      'O Xenia não requer BIOS. Jogos são dumps dos seus próprios discos de Xbox 360 — nenhuma ROM é baixada aqui.',
  },
];

const byId = (id) => CATALOG.find((e) => e.id === id) || null;

function assertAllowedUrl(url) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new Error(`Host não permitido para download de emulador: ${parsed.hostname}`);
  }
  return parsed;
}

function sevenZipPath() {
  // 7zip-bin traz o 7za da plataforma; empacotado, ele fica fora do asar
  // (asarUnpack) porque binário não executa de dentro do arquivo asar.
  const { path7za } = require('7zip-bin');
  return path7za.replace('app.asar', 'app.asar.unpacked');
}

async function resolveLatest(id, fetchImpl) {
  const emu = byId(id);
  if (!emu) throw new Error(`Emulador desconhecido: ${id}`);
  const doFetch = fetchImpl || fetch;
  const apiUrl = `https://api.github.com/repos/${emu.repo}/releases/latest`;
  assertAllowedUrl(apiUrl);
  const res = await doFetch(apiUrl, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'W3Labs-EmulAI/4.0.0',
    },
  });
  if (!res.ok) {
    throw new Error(
      `GitHub respondeu ${res.status} ao consultar a última versão do ${emu.name}` +
        (res.status === 403 ? ' (limite da API pública — tente de novo em alguns minutos)' : ''),
    );
  }
  const release = await res.json();
  const asset = (release.assets || []).find((a) => emu.assetPattern.test(a.name));
  if (!asset) {
    throw new Error(`Nenhum pacote Windows encontrado na release mais recente do ${emu.name}.`);
  }
  assertAllowedUrl(asset.browser_download_url);
  return {
    id: emu.id,
    version: release.name || release.tag_name,
    tag: release.tag_name,
    publishedAt: release.published_at,
    assetName: asset.name,
    size: asset.size,
    downloadUrl: asset.browser_download_url,
    releaseUrl: release.html_url,
    officialPage: emu.officialPage,
  };
}

function emulatorsRoot(dataRoot) {
  return path.join(dataRoot, 'Emuladores');
}
function registryPath(dataRoot) {
  return path.join(emulatorsRoot(dataRoot), 'registry.json');
}
async function readEmuRegistry(dataRoot) {
  try {
    const parsed = JSON.parse(await fs.promises.readFile(registryPath(dataRoot), 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}
async function writeEmuRegistry(dataRoot, registry) {
  const file = registryPath(dataRoot);
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.promises.writeFile(tmp, JSON.stringify(registry, null, 2), 'utf8');
  await fs.promises.rename(tmp, file);
}

async function findExe(dir, candidates, depth = 0) {
  if (depth > 3) return null;
  let entries;
  try {
    entries = await fs.promises.readdir(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  for (const entry of entries) {
    if (entry.isFile() && candidates.includes(entry.name.toLowerCase())) {
      return path.join(dir, entry.name);
    }
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const found = await findExe(path.join(dir, entry.name), candidates, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function extractArchive(archivePath, destDir) {
  return new Promise((resolve, reject) => {
    execFile(
      sevenZipPath(),
      ['x', '-y', `-o${destDir}`, archivePath],
      { windowsHide: true, maxBuffer: 16 * 1024 * 1024 },
      (err, stdout) => {
        if (err) reject(new Error(`Falha ao extrair ${path.basename(archivePath)}: ${err.message}`));
        else resolve(stdout);
      },
    );
  });
}

/**
 * Baixa e instala um emulador. onProgress({id, phase, received, total,
 * percent, speedBps}) — phase: resolvendo|baixando|extraindo|concluido.
 * signal: AbortSignal para cancelar (o .part é removido).
 */
async function installEmulator(id, { dataRoot, onProgress, signal, fetchImpl } = {}) {
  const emu = byId(id);
  if (!emu) throw new Error(`Emulador desconhecido: ${id}`);
  if (!dataRoot) throw new Error('installEmulator: dataRoot obrigatório.');
  const progress = (p) => {
    try {
      if (onProgress) onProgress({ id, ...p });
    } catch {
      /* progresso é só exibição */
    }
  };
  progress({ phase: 'resolvendo', received: 0, total: 0, percent: 0, speedBps: 0 });
  const latest = await resolveLatest(id, fetchImpl);

  const root = emulatorsRoot(dataRoot);
  const downloadDir = path.join(root, '.downloads');
  await fs.promises.mkdir(downloadDir, { recursive: true });
  const partPath = path.join(downloadDir, `${latest.assetName}.part`);
  const archivePath = path.join(downloadDir, latest.assetName);

  assertAllowedUrl(latest.downloadUrl);
  const doFetch = fetchImpl || fetch;
  const res = await doFetch(latest.downloadUrl, {
    headers: { 'User-Agent': 'W3Labs-EmulAI/4.0.0' },
    signal,
    redirect: 'follow',
  });
  if (!res.ok || !res.body) {
    throw new Error(`Download do ${emu.name} falhou (HTTP ${res.status}).`);
  }
  // O redirect final também precisa estar na allowlist.
  if (res.url) assertAllowedUrl(res.url);

  const total = Number(res.headers.get('content-length')) || latest.size;
  const sha256 = crypto.createHash('sha256');
  let received = 0;
  const startedAt = Date.now();
  let lastReport = 0;
  const out = fs.createWriteStream(partPath);
  // Erros do stream (ex.: escrita pendente após cancelar) são tratados
  // no catch abaixo; sem este listener eles derrubariam o processo.
  out.on('error', () => {});
  try {
    for await (const chunk of res.body) {
      if (signal && signal.aborted) throw new Error('Download cancelado.');
      if (signal && signal.aborted) throw new Error('Download cancelado.');
      const buf = Buffer.from(chunk);
      sha256.update(buf);
      received += buf.length;
      if (!out.write(buf)) await new Promise((r) => out.once('drain', r));
      const now = Date.now();
      if (now - lastReport > 200 || received === total) {
        lastReport = now;
        const elapsed = Math.max((now - startedAt) / 1000, 0.001);
        progress({
          phase: 'baixando',
          received,
          total,
          percent: total ? Math.min(100, (received / total) * 100) : 0,
          speedBps: received / elapsed,
        });
      }
    }
    await new Promise((resolve, reject) => out.end((e) => (e ? reject(e) : resolve())));
  } catch (err) {
    out.destroy();
    await fs.promises.rm(partPath, { force: true });
    throw err.name === 'AbortError' ? new Error('Download cancelado.') : err;
  }

  if (latest.size && received !== latest.size) {
    await fs.promises.rm(partPath, { force: true });
    throw new Error(
      `Tamanho baixado (${received} bytes) difere do publicado (${latest.size} bytes) — download descartado, tente de novo.`,
    );
  }
  const digest = sha256.digest('hex');
  await fs.promises.rename(partPath, archivePath);

  progress({ phase: 'extraindo', received, total, percent: 100, speedBps: 0 });
  const staging = path.join(root, `.staging-${emu.id}`);
  await fs.promises.rm(staging, { recursive: true, force: true });
  await fs.promises.mkdir(staging, { recursive: true });
  try {
    await extractArchive(archivePath, staging);
    const exeInStaging = await findExe(staging, emu.exeCandidates);
    if (!exeInStaging) {
      throw new Error(
        `Pacote do ${emu.name} extraído, mas o executável (${emu.exeCandidates.join(' ou ')}) não foi encontrado — instalação cancelada.`,
      );
    }
    const destDir = path.join(root, emu.folder);
    const backupDir = path.join(root, `.backup-${emu.id}`);
    await fs.promises.rm(backupDir, { recursive: true, force: true });
    let hadPrevious = false;
    try {
      await fs.promises.rename(destDir, backupDir);
      hadPrevious = true;
    } catch {
      /* primeira instalação */
    }
    try {
      await fs.promises.rename(staging, destDir);
    } catch (err) {
      if (hadPrevious) await fs.promises.rename(backupDir, destDir).catch(() => {});
      throw err;
    }
    await fs.promises.rm(backupDir, { recursive: true, force: true });
    const exe = await findExe(destDir, emu.exeCandidates);
    const record = {
      id: emu.id,
      name: emu.name,
      version: latest.version,
      tag: latest.tag,
      assetName: latest.assetName,
      size: received,
      sha256: digest,
      installedAt: new Date().toISOString(),
      folder: destDir,
      exe,
      source: latest.downloadUrl,
    };
    const registry = await readEmuRegistry(dataRoot);
    registry[emu.id] = record;
    await writeEmuRegistry(dataRoot, registry);
    await fs.promises.rm(archivePath, { force: true });
    progress({ phase: 'concluido', received, total, percent: 100, speedBps: 0 });
    return record;
  } catch (err) {
    await fs.promises.rm(staging, { recursive: true, force: true });
    throw err;
  }
}

async function listEmulators(dataRoot) {
  const registry = await readEmuRegistry(dataRoot);
  const out = [];
  for (const emu of CATALOG) {
    const record = registry[emu.id] || null;
    let exeExists = false;
    if (record && record.exe) {
      try {
        exeExists = (await fs.promises.stat(record.exe)).isFile();
      } catch {
        exeExists = false;
      }
    }
    out.push({
      id: emu.id,
      consoleId: emu.consoleId,
      consoleName: emu.consoleName,
      name: emu.name,
      repo: emu.repo,
      officialPage: emu.officialPage,
      byob: emu.byob,
      installed: record && exeExists ? record : null,
      brokenRecord: record && !exeExists ? record : null,
    });
  }
  return out;
}

async function removeEmulator(id, dataRoot) {
  const emu = byId(id);
  if (!emu) throw new Error(`Emulador desconhecido: ${id}`);
  const root = emulatorsRoot(dataRoot);
  const destDir = path.resolve(path.join(root, emu.folder));
  if (!destDir.startsWith(path.resolve(root) + path.sep)) {
    throw new Error('removeEmulator: caminho fora da pasta de emuladores.');
  }
  await fs.promises.rm(destDir, { recursive: true, force: true });
  const registry = await readEmuRegistry(dataRoot);
  delete registry[emu.id];
  await writeEmuRegistry(dataRoot, registry);
  return true;
}

async function openEmulator(id, dataRoot) {
  const emu = byId(id);
  if (!emu) throw new Error(`Emulador desconhecido: ${id}`);
  const registry = await readEmuRegistry(dataRoot);
  const record = registry[emu.id];
  if (!record || !record.exe) throw new Error(`${emu.name} não está instalado.`);
  const root = path.resolve(emulatorsRoot(dataRoot));
  const exe = path.resolve(record.exe);
  if (!exe.startsWith(root + path.sep)) {
    throw new Error('openEmulator: executável fora da pasta de emuladores — abertura bloqueada.');
  }
  const stat = await fs.promises.stat(exe);
  if (!stat.isFile()) throw new Error(`Executável do ${emu.name} não encontrado: ${exe}`);
  const child = spawn(exe, [], {
    cwd: path.dirname(exe),
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
  });
  child.unref();
  return { exe, pid: child.pid };
}

function registerEmulatorHandlers({ ipcMain, shell, app, getWindow, net }) {
  // net.fetch (Chromium) respeita o proxy do sistema; se ele falhar,
  // tenta o fetch global do Node como reserva.
  const fetchImpl = net && net.fetch
    ? async (url, opts) => {
        try {
          return await net.fetch(url, opts);
        } catch (err) {
          if (opts && opts.signal && opts.signal.aborted) throw err;
          return fetch(url, opts);
        }
      }
    : undefined;
  const controllers = new Map(); // id -> AbortController
  const dataRoot = async () => {
    await ensureDataFolders(app);
    return getDataPaths(app).root;
  };

  ipcMain.handle('w3:emu-list', async () => listEmulators(await dataRoot()));
  ipcMain.handle('w3:emu-check', async () => {
    const results = {};
    for (const emu of CATALOG) {
      try {
        results[emu.id] = await resolveLatest(emu.id, fetchImpl);
      } catch (err) {
        results[emu.id] = { id: emu.id, error: String(err.message || err) };
      }
    }
    return results;
  });
  ipcMain.handle('w3:emu-install', async (_event, id) => {
    if (!byId(id)) throw new Error(`Emulador desconhecido: ${id}`);
    if (controllers.has(id)) throw new Error('Download já em andamento para este emulador.');
    const controller = new AbortController();
    controllers.set(id, controller);
    const win = getWindow && getWindow();
    try {
      return await installEmulator(id, {
        dataRoot: await dataRoot(),
        fetchImpl,
        signal: controller.signal,
        onProgress: (p) => {
          if (win && !win.isDestroyed()) win.webContents.send('w3:emu-progress', p);
        },
      });
    } finally {
      controllers.delete(id);
    }
  });
  ipcMain.handle('w3:emu-cancel', (_event, id) => {
    const controller = controllers.get(id);
    if (controller) controller.abort();
    return !!controller;
  });
  ipcMain.handle('w3:emu-remove', async (_event, id) => removeEmulator(id, await dataRoot()));
  ipcMain.handle('w3:emu-open', async (_event, id) => openEmulator(id, await dataRoot()));
  ipcMain.handle('w3:emu-folder', async (_event, id) => {
    const emu = byId(id);
    if (!emu) throw new Error(`Emulador desconhecido: ${id}`);
    const root = await dataRoot();
    const dir = path.join(emulatorsRoot(root), emu.folder);
    await fs.promises.mkdir(dir, { recursive: true });
    const error = await shell.openPath(dir);
    if (error) throw new Error(error);
    return dir;
  });
}

module.exports = {
  CATALOG,
  ALLOWED_HOSTS,
  resolveLatest,
  installEmulator,
  listEmulators,
  removeEmulator,
  openEmulator,
  registerEmulatorHandlers,
};
