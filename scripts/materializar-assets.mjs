#!/usr/bin/env node
/**
 * Materializa os assets binários do W3Labs-EmulAI a partir de texto base64.
 *
 * Por quê: o repositório é publicado por snapshot de arquivos de texto, então
 * binários (logo, imagens dinâmicas, fontes, ícones, sqlite inicial) viajam
 * como arquivos `.b64.txt` em `assets-base64/` + `assets-base64/manifest.json`
 * (caminho, tamanho e SHA-256 de cada arquivo). Este script recria os
 * binários byte a byte e confere o hash — é o que o workflow de release roda
 * antes do electron-builder, e também serve para um clone limpo local.
 *
 * Uso:
 *   node scripts/materializar-assets.mjs           # recria + verifica hashes
 *   node scripts/materializar-assets.mjs --check   # só verifica (não grava)
 *   node scripts/materializar-assets.mjs --gerar   # regenera .b64.txt/manifest
 *                                                  # a partir dos binários atuais
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'assets-base64', 'manifest.json');
const mode = process.argv[2] || '';

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const rel = (p) => relative(ROOT, p).split('\\').join('/');

function gerar() {
  const patterns = [
    ['apps/desktop-web', ['.webp', '.png', '.woff2']],
    ['apps/electron/assets', ['.png', '.ico']],
    ['packaging', ['.sqlite']],
  ];
  const files = [];
  const walk = (dir, exts, depth) => {
    for (const name of readdirSync(dir).sort()) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) { if (depth > 0) walk(p, exts, depth - 1); }
      else if (exts.some((e) => name.endsWith(e))) files.push(p);
    }
  };
  for (const [dir, exts] of patterns) walk(join(ROOT, dir), exts, dir === 'packaging' ? 0 : 6);
  const entries = files.sort().map((p) => {
    const data = readFileSync(p);
    const b64Path = join(ROOT, 'assets-base64', rel(p) + '.b64.txt');
    mkdirSync(dirname(b64Path), { recursive: true });
    writeFileSync(b64Path, data.toString('base64').replace(/(.{76})/g, '$1\n') + '\n');
    return { path: rel(p), b64: rel(b64Path), bytes: data.length, sha256: sha256(data) };
  });
  writeFileSync(MANIFEST, JSON.stringify({ version: '4.0.0', files: entries }, null, 2) + '\n');
  console.log(`Gerados ${entries.length} arquivos base64 + manifest.json`);
}

function materializar(checkOnly) {
  const { files } = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  let ok = 0;
  for (const f of files) {
    const b64 = readFileSync(join(ROOT, f.b64), 'utf8').replace(/\s+/g, '');
    const data = Buffer.from(b64, 'base64');
    if (data.length !== f.bytes || sha256(data) !== f.sha256) {
      console.error(`FALHA ${f.path}: tamanho/hash não conferem com o manifest`);
      process.exitCode = 1;
      continue;
    }
    const dest = join(ROOT, f.path);
    if (!checkOnly) {
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, data);
    } else if (!existsSync(dest) || sha256(readFileSync(dest)) !== f.sha256) {
      console.error(`DIVERGE ${f.path}: binário local ausente ou diferente do manifest`);
      process.exitCode = 1;
      continue;
    }
    ok++;
  }
  console.log(`${checkOnly ? 'Verificados' : 'Materializados'} ${ok}/${files.length} assets binários (SHA-256 conferido)`);
  if (ok !== files.length) process.exitCode = 1;
}

if (mode === '--gerar') gerar();
else materializar(mode === '--check');
