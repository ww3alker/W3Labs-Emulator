'use strict';
/**
 * Wikipédia (API pública, sem chave) — busca de logos/imagens/descrições
 * de jogos, consoles, controles e fabricantes.
 *
 * Segurança: allowlist estrita de hosts (*.wikipedia.org para a API;
 * imagens só são devolvidas como URL de upload.wikimedia.org /
 * thumb.wikimedia.org — nada é baixado nem embutido no app/repo).
 * User-Agent identificável, como pede a política da Wikimedia.
 * O renderer recebe só {title, img, desc, url, lang}; cache fica no
 * renderer (localStorage do usuário).
 */
const UA = 'W3Labs-EmulAI/4.2.0 (app desktop W3 Labs; contato via github.com/ww3alker/W3Labs-Emulator)';
const LANGS = ['pt', 'en'];

function wikiUrl(lang, params) {
  const u = new URL(`https://${lang}.wikipedia.org/w/api.php`);
  u.searchParams.set('action', 'query');
  u.searchParams.set('format', 'json');
  u.searchParams.set('formatversion', '2');
  u.searchParams.set('prop', 'pageimages|extracts|info');
  u.searchParams.set('inprop', 'url');
  u.searchParams.set('pithumbsize', '1000');
  u.searchParams.set('exintro', '1');
  u.searchParams.set('explaintext', '1');
  u.searchParams.set('exsentences', '3');
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u.toString();
}

function cleanPage(p, lang) {
  if (!p || p.missing) return null;
  let img = (p.thumbnail && p.thumbnail.source) || null;
  if (img) {
    try {
      const host = new URL(img).hostname;
      if (!/(^|\.)wikimedia\.org$/.test(host)) img = null;
    } catch { img = null; }
  }
  const desc = (p.extract || '').trim();
  if (!img && !desc) return null;
  return {
    title: p.title || '',
    img,
    desc: desc.slice(0, 600),
    url: p.fullurl || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent((p.title || '').replace(/ /g, '_'))}`,
    lang,
  };
}

async function fetchJson(net, url) {
  const fetchFn = net && net.fetch ? net.fetch.bind(net) : fetch;
  const res = await fetchFn(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

async function lookup(net, term) {
  let fallback = null;
  for (const lang of LANGS) {
    try {
      let data = await fetchJson(net, wikiUrl(lang, { titles: term, redirects: '1' }));
      let pages = (data.query && data.query.pages) || [];
      let hit = cleanPage(pages[0], lang);
      if (hit && hit.img) return hit;
      if (hit && !fallback) fallback = hit;
      data = await fetchJson(net, wikiUrl(lang, {
        generator: 'search', gsrsearch: term, gsrlimit: '5', gsrnamespace: '0',
      }));
      pages = ((data.query && data.query.pages) || []).sort((a, b) => (a.index || 99) - (b.index || 99));
      const norm = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      for (const p of pages) {
        hit = cleanPage(p, lang);
        if (!hit) continue;
        const t = norm(hit.title), q = norm(term);
        if (!t.includes(q) && !q.includes(t)) continue; // evita imagem de outro assunto
        if (hit.img) return hit;
        if (!fallback) fallback = hit;
      }
    } catch { /* tenta o próximo idioma; fallback silencioso no renderer */ }
  }
  return fallback;
}

async function search(net, term) {
  const out = [];
  for (const lang of LANGS) {
    try {
      const data = await fetchJson(net, wikiUrl(lang, {
        generator: 'search', gsrsearch: term, gsrlimit: '8', gsrnamespace: '0',
      }));
      const pages = ((data.query && data.query.pages) || []).sort((a, b) => (a.index || 99) - (b.index || 99));
      for (const p of pages) {
        const hit = cleanPage(p, lang);
        if (hit) out.push(hit);
      }
      if (out.length) break;
    } catch { /* próximo idioma */ }
  }
  return out.slice(0, 8);
}

function registerWikiHandlers({ ipcMain, net }) {
  const validTerm = (t) => typeof t === 'string' && t.trim().length >= 2 && t.length <= 160;
  ipcMain.handle('w3:wiki-lookup', async (_e, term) => {
    if (!validTerm(term)) return null;
    return lookup(net, term.trim());
  });
  ipcMain.handle('w3:wiki-search', async (_e, term) => {
    if (!validTerm(term)) return [];
    return search(net, term.trim());
  });
}

module.exports = { registerWikiHandlers, _test: { wikiUrl, cleanPage } };
