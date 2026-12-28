'use strict';
/**
 * Preload do W3Labs-EmulAI — ponte mínima e tipada entre renderer e main.
 *
 * O renderer detecta o Electron com `window.w3Electron?.isElectron`.
 * Fora do Electron (HTML standalone no navegador) a interface segue
 * funcionando com os fallbacks web (input file, localStorage etc.).
 *
 * Segurança: contextIsolation ligado, nodeIntegration desligado e
 * sandbox ligado; só os métodos abaixo atravessam a ponte.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('w3Electron', {
  isElectron: true,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    // Versão do app (package.json), injetada pelo main via
    // additionalArguments: --w3-app-version=<x.y.z>
    app:
      (process.argv.find((arg) => arg.startsWith('--w3-app-version=')) || '')
        .split('=')[1] || null,
  },
  platform: process.platform,

  /** Caminhos das pastas de dados: { userData, root, bios, roms, ... } */
  getDataPaths: () => ipcRenderer.invoke('w3:get-data-paths'),
  /** Cria BIOS/ROMs/Saves/States/Shaders/Cheats/Patches/Logs e devolve os caminhos. */
  ensureDataFolders: () => ipcRenderer.invoke('w3:ensure-data-folders'),
  /** Abre no explorador a raiz de dados ou uma subpasta conhecida. */
  openDataFolder: (sub) => ipcRenderer.invoke('w3:open-data-folder', sub),

  /** Diálogo nativo: retorna array de caminhos (vazio se cancelar). */
  pickBiosFiles: () => ipcRenderer.invoke('w3:pick-bios-files'),
  pickRomFiles: () => ipcRenderer.invoke('w3:pick-rom-files'),
  /** Diálogo nativo de pasta: caminho escolhido ou null. */
  pickFolder: () => ipcRenderer.invoke('w3:pick-folder'),

  /** MD5 + SHA-256 (streaming) de um arquivo: { path, name, size, md5, sha256 }. */
  hashFile: (filePath) => ipcRenderer.invoke('w3:hash-file', filePath),
  /** Lista rasa de uma pasta de dados/escolhida: [{ name, path, isDirectory, extension, size, modifiedAt }]. */
  listFolder: (folderPath) => ipcRenderer.invoke('w3:list-folder', folderPath),

  /** Registry JSON em userData (metadados apenas). */
  readRegistry: () => ipcRenderer.invoke('w3:read-registry'),
  writeRegistry: (obj) => ipcRenderer.invoke('w3:write-registry', obj),

  /**
   * Emuladores oficiais (PCSX2/RPCS3/Xenia): download automático da
   * fonte oficial com progresso. install resolve com o registro
   * instalado; onProgress recebe {id, phase, received, total, percent,
   * speedBps} e retorna função para cancelar a escuta.
   */
  emulators: {
    list: () => ipcRenderer.invoke('w3:emu-list'),
    check: () => ipcRenderer.invoke('w3:emu-check'),
    install: (id) => ipcRenderer.invoke('w3:emu-install', id),
    cancel: (id) => ipcRenderer.invoke('w3:emu-cancel', id),
    remove: (id) => ipcRenderer.invoke('w3:emu-remove', id),
    open: (id) => ipcRenderer.invoke('w3:emu-open', id),
    folder: (id) => ipcRenderer.invoke('w3:emu-folder', id),
    onProgress: (callback) => {
      if (typeof callback !== 'function') return () => {};
      const listener = (_event, progress) => callback(progress);
      ipcRenderer.on('w3:emu-progress', listener);
      return () => ipcRenderer.removeListener('w3:emu-progress', listener);
    },
  },

  /**
   * EmulAI online (UnoRouter, modelo free-auto): a chave fica só no
   * processo principal (safeStorage) ou na variável de ambiente
   * UNOROUTER_API_KEY — nunca volta ao renderer, só o status.
   * chat resolve com {ok,text} e emite chunks via onChunk.
   */
  ai: {
    status: () => ipcRenderer.invoke('w3:ai-status'),
    setKey: (key) => ipcRenderer.invoke('w3:ai-set-key', key),
    clearKey: () => ipcRenderer.invoke('w3:ai-clear-key'),
    setModel: (model) => ipcRenderer.invoke('w3:ai-set-model', model),
    test: () => ipcRenderer.invoke('w3:ai-test'),
    chat: (payload) => ipcRenderer.invoke('w3:ai-chat', payload),
    cancel: (requestId) => ipcRenderer.invoke('w3:ai-cancel', requestId),
    onChunk: (callback) => {
      if (typeof callback !== 'function') return () => {};
      const listener = (_event, chunk) => callback(chunk);
      ipcRenderer.on('w3:ai-chunk', listener);
      return () => ipcRenderer.removeListener('w3:ai-chunk', listener);
    },
  },

  /** Wikipédia (API pública sem chave): logos/imagens/descrições.
   *  lookup(term) -> {title,img,desc,url,lang}|null; search(term) -> lista.
   *  Imagens são URLs do Wikimedia (crédito no app), nada é embutido. */
  wiki: {
    lookup: (term) => ipcRenderer.invoke('w3:wiki-lookup', term),
    search: (term) => ipcRenderer.invoke('w3:wiki-search', term),
  },

  /** Abre URL externa (só http/https) no navegador padrão. */
  openExternal: (url) => ipcRenderer.invoke('w3:open-external', url),

  /**
   * Ações do menu nativo: 'importar-bios' | 'importar-roms' |
   * 'abrir-pasta-dados' | 'sobre' | 'instalacao'.
   * Retorna função para cancelar a escuta.
   */
  onMenuAction: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, action) => callback(action);
    ipcRenderer.on('w3:menu-action', listener);
    return () => ipcRenderer.removeListener('w3:menu-action', listener);
  },
});
