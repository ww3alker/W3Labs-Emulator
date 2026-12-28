'use strict';
/**
 * EmulAI online via UnoRouter (OpenAI-compatível, streaming SSE).
 *
 * Segurança da chave (regra do projeto):
 * - Nenhuma chave existe no código/repositório/HTML.
 * - A chave entra só no PC do usuário: Ajustes → IA UnoRouter
 *   (criptografada com safeStorage no userData) ou pela variável de
 *   ambiente UNOROUTER_API_KEY (prioridade).
 * - A chave NUNCA volta ao renderer: só status configurada/não.
 * - Base URL fixa (allowlist): https://api.unorouter.com/v1
 *   (deps.baseUrl existe apenas para testes locais com mock; o
 *   renderer não tem como alterá-la.)
 */
const fs = require('node:fs');
const path = require('node:path');

const BASE_URL = 'https://api.unorouter.com/v1';
const DEFAULT_MODEL = 'free-auto';
const MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,79}$/;

function cleanModel(model) {
  const m = typeof model === 'string' ? model.trim() : '';
  return MODEL_RE.test(m) ? m : DEFAULT_MODEL;
}

function friendlyError(status) {
  if (status === 401 || status === 403) {
    return { code: 'auth', message: 'A UnoRouter recusou a chave (401). Confira a chave em Ajustes → IA UnoRouter e teste de novo.' };
  }
  if (status === 429) {
    return { code: 'quota', message: 'Limite do plano free da UnoRouter atingido agora (429). Aguarde um pouco ou use os comandos locais da EmulAI.' };
  }
  if (status === 503 || status === 502) {
    return { code: 'unavailable', message: 'A UnoRouter está indisponível no momento (503). Tente de novo em instantes; os comandos locais seguem funcionando.' };
  }
  return { code: 'http-' + status, message: 'A UnoRouter respondeu com erro HTTP ' + status + '.' };
}

/** Extrai deltas de texto de um bloco SSE (linhas "data: {...}"). */
function sseDeltas(block) {
  const out = [];
  for (const line of String(block).split(/\r?\n/)) {
    const t = line.trim();
    if (!t.startsWith('data:')) continue;
    const data = t.slice(5).trim();
    if (!data || data === '[DONE]') continue;
    try {
      const json = JSON.parse(data);
      const choice = json.choices && json.choices[0];
      const delta = choice && (choice.delta || choice.message);
      if (delta && typeof delta.content === 'string' && delta.content) out.push(delta.content);
    } catch { /* linha parcial/keep-alive: ignora */ }
  }
  return out;
}

function createAiService(deps = {}) {
  const app = deps.app;
  const safeStorage = deps.safeStorage || null;
  const env = deps.env || process.env;
  const baseUrl = (deps.baseUrl || BASE_URL).replace(/\/+$/, '');
  const fetchImpl = deps.fetchImpl || null; // Electron net.fetch ou global
  const active = new Map(); // requestId -> AbortController

  const storeFile = () => path.join(app.getPath('userData'), 'emulai-ai.json');

  function readStore() {
    try {
      const raw = fs.readFileSync(storeFile(), 'utf8');
      const obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? obj : {};
    } catch { return {}; }
  }
  function writeStore(obj) {
    const file = storeFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(obj), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, file);
  }
  const encryptionAvailable = () => {
    try { return !!(safeStorage && safeStorage.isEncryptionAvailable()); }
    catch { return false; }
  };
  function savedKey() {
    const store = readStore();
    if (!store.keyEnc || !encryptionAvailable()) return null;
    try {
      return safeStorage.decryptString(Buffer.from(store.keyEnc, 'base64')) || null;
    } catch { return null; }
  }
  function resolveKey() {
    const fromEnv = typeof env.UNOROUTER_API_KEY === 'string' ? env.UNOROUTER_API_KEY.trim() : '';
    if (fromEnv) return { key: fromEnv, source: 'env' };
    const key = savedKey();
    return key ? { key, source: 'saved' } : { key: null, source: null };
  }
  function currentModel() {
    const fromEnv = typeof env.UNOROUTER_MODEL === 'string' ? env.UNOROUTER_MODEL.trim() : '';
    if (fromEnv) return cleanModel(fromEnv);
    return cleanModel(readStore().model);
  }

  function status() {
    const { source } = resolveKey();
    return {
      configured: !!source,
      source, // 'env' | 'saved' | null — nunca a chave
      model: currentModel(),
      baseUrl: BASE_URL,
      encryptionAvailable: encryptionAvailable(),
    };
  }

  function setKey(key) {
    const value = typeof key === 'string' ? key.trim() : '';
    if (value.length < 8 || value.length > 512 || /\s/.test(value)) {
      return { ok: false, code: 'invalid', message: 'Chave inválida: cole a chave completa, sem espaços.' };
    }
    if (!encryptionAvailable()) {
      return { ok: false, code: 'no-encryption', message: 'Criptografia do sistema indisponível neste PC. Use a variável de ambiente UNOROUTER_API_KEY em vez de salvar a chave.' };
    }
    const store = readStore();
    store.keyEnc = safeStorage.encryptString(value).toString('base64');
    store.savedAt = new Date().toISOString();
    writeStore(store);
    return { ok: true, status: status() };
  }

  function clearKey() {
    const store = readStore();
    delete store.keyEnc;
    delete store.savedAt;
    writeStore(store);
    return { ok: true, status: status() };
  }

  function setModel(model) {
    const store = readStore();
    store.model = cleanModel(model);
    writeStore(store);
    return { ok: true, status: status() };
  }

  function doFetch(url, init) {
    if (fetchImpl) return fetchImpl(url, init);
    return fetch(url, init); // Node 18+/Electron main
  }

  async function request({ messages, model, stream, signal, timeoutMs }) {
    const { key } = resolveKey();
    if (!key) {
      const err = new Error('Chave da UnoRouter não configurada. Abra Ajustes → IA UnoRouter, cole sua chave e toque em Testar conexão.');
      err.code = 'no-key';
      throw err;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('timeout')), timeoutMs || 120000);
    const onAbort = () => controller.abort(signal && signal.reason);
    if (signal) {
      if (signal.aborted) controller.abort(signal.reason);
      else signal.addEventListener('abort', onAbort, { once: true });
    }
    try {
      const res = await doFetch(baseUrl + '/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + key,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ model: cleanModel(model || currentModel()), messages, stream: !!stream }),
        signal: controller.signal,
      });
      // O vínculo de cancelamento/timeout precisa viver até o corpo
      // (streaming) ser consumido; quem chama invoca cleanup() no fim.
      const cleanup = () => {
        clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', onAbort);
      };
      return { res, cleanup, controller };
    } catch (e) {
      if (controller.signal.aborted) {
        const reason = controller.signal.reason;
        const err = new Error(reason && reason.message === 'timeout'
          ? 'A UnoRouter demorou demais para responder (timeout). Tente de novo.'
          : 'Resposta cancelada.');
        err.code = reason && reason.message === 'timeout' ? 'timeout' : 'cancelled';
        throw err;
      }
      const err = new Error('Sem conexão com a UnoRouter (rede/offline). Os comandos locais da EmulAI seguem funcionando.');
      err.code = 'network';
      throw err;
    }
  }

  async function throwForStatus(res) {
    if (res.ok) return;
    let detail = '';
    try { detail = (await res.text()).slice(0, 300); } catch { /* sem corpo */ }
    const friendly = friendlyError(res.status);
    const err = new Error(friendly.message);
    err.code = friendly.code;
    err.status = res.status;
    err.detail = detail.replace(/Bearer\s+\S+/gi, 'Bearer [oculto]');
    throw err;
  }

  async function test() {
    const started = Date.now();
    try {
      const { res, cleanup } = await request({
        messages: [{ role: 'user', content: 'ping' }],
        stream: false,
        timeoutMs: 30000,
      });
      try {
        await throwForStatus(res);
        try { await res.text(); } catch { /* corpo opcional */ }
      } finally { cleanup(); }
      return { ok: true, model: currentModel(), latencyMs: Date.now() - started, status: status() };
    } catch (e) {
      return { ok: false, code: e.code || 'error', message: e.message, status: status() };
    }
  }

  function validateMessages(messages) {
    if (!Array.isArray(messages) || !messages.length || messages.length > 40) return null;
    const out = [];
    for (const m of messages) {
      if (!m || !['system', 'user', 'assistant'].includes(m.role)) return null;
      const content = typeof m.content === 'string' ? m.content.slice(0, 12000) : '';
      if (!content.trim()) continue;
      out.push({ role: m.role, content });
    }
    return out.length ? out : null;
  }

  async function chat({ requestId, messages, model } = {}, onChunk) {
    const clean = validateMessages(messages);
    if (!clean) return { ok: false, code: 'invalid', message: 'Mensagem inválida.' };
    const id = typeof requestId === 'string' && requestId ? requestId : 'req-' + Date.now();
    const controller = new AbortController();
    active.set(id, controller);
    let text = '';
    let cleanup = () => {};
    try {
      const opened = await request({ messages: clean, model, stream: true, signal: controller.signal });
      const res = opened.res; cleanup = opened.cleanup;
      await throwForStatus(res);
      const emit = (delta) => {
        text += delta;
        if (typeof onChunk === 'function') onChunk({ requestId: id, delta });
      };
      if (res.body && typeof res.body.getReader === 'function') {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split(/\r?\n\r?\n/);
          buffer = parts.pop();
          for (const part of parts) for (const d of sseDeltas(part)) emit(d);
        }
        buffer += decoder.decode();
        for (const d of sseDeltas(buffer)) emit(d);
      } else {
        // Fallback sem stream legível: corpo inteiro (SSE ou JSON).
        const body = await res.text();
        const deltas = sseDeltas(body);
        if (deltas.length) deltas.forEach(emit);
        else {
          try {
            const json = JSON.parse(body);
            const content = json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
            if (content) emit(content);
          } catch { /* corpo vazio */ }
        }
      }
      if (!text.trim()) {
        return { ok: false, code: 'empty', message: 'A UnoRouter respondeu vazio (modelo free pode oscilar). Tente de novo.', text };
      }
      return { ok: true, text, model: cleanModel(model || currentModel()) };
    } catch (e) {
      const cancelled = controller.signal.aborted;
      return {
        ok: false,
        code: cancelled ? 'cancelled' : (e.code || 'error'),
        message: cancelled ? 'Resposta cancelada.' : e.message,
        text,
      };
    } finally {
      cleanup();
      active.delete(id);
    }
  }

  function cancel(requestId) {
    const controller = active.get(requestId);
    if (controller) controller.abort(new Error('cancelled'));
    return { ok: !!controller };
  }

  return { status, setKey, clearKey, setModel, test, chat, cancel };
}

function registerAiHandlers({ ipcMain, app, safeStorage, net }) {
  const service = createAiService({
    app,
    safeStorage,
    fetchImpl: net && typeof net.fetch === 'function' ? net.fetch.bind(net) : null,
  });
  ipcMain.handle('w3:ai-status', () => service.status());
  ipcMain.handle('w3:ai-set-key', (_event, key) => service.setKey(key));
  ipcMain.handle('w3:ai-clear-key', () => service.clearKey());
  ipcMain.handle('w3:ai-set-model', (_event, model) => service.setModel(model));
  ipcMain.handle('w3:ai-test', () => service.test());
  ipcMain.handle('w3:ai-cancel', (_event, requestId) => service.cancel(requestId));
  ipcMain.handle('w3:ai-chat', (event, payload) =>
    service.chat(payload || {}, (chunk) => {
      if (!event.sender.isDestroyed()) event.sender.send('w3:ai-chunk', chunk);
    }));
  return service;
}

module.exports = { registerAiHandlers, createAiService, sseDeltas, BASE_URL, DEFAULT_MODEL };
