// Client for the Python backend (services/python-backend). Hash-only BIOS
// validation: binaries are never uploaded (BYOB).
import type {BiosManifest} from './biosManifest';
import type {BiosValidationResult} from '../native/W3EmulatorJSI';

const BASE = 'http://127.0.0.1:8000'; // dev default; set per-environment in Settings

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: {'Content-Type': 'application/json', ...(init?.headers ?? {})}, ...init});
  if (!res.ok) { throw new Error(`${path} -> HTTP ${res.status}`); }
  return res.json() as Promise<T>;
}

export const api = {
  getBiosManifest: () => json<BiosManifest>('/api/v1/bios/manifest'),
  validateBiosByHash: (body: {filename: string; size_bytes: number; md5?: string; sha256?: string}) =>
    json<BiosValidationResult>('/api/v1/bios/validate', {method: 'POST', body: JSON.stringify(body)}),
  matchLibrary: (items: unknown[], references: unknown[] = []) =>
    json<{matches: Array<{filename: string; status: string; message: string}>}>(
      '/api/v1/library/match', {method: 'POST', body: JSON.stringify({items, references})}),
  putSave: async (gameUid: string, slot: number, dataBase64: string, etag?: string) => {
    const res = await fetch(`${BASE}/api/v1/sync/saves/${encodeURIComponent(gameUid)}`, {
      method: 'PUT', headers: {'Content-Type': 'application/json',
        ...(etag ? {'If-Match': etag} : {})},
      body: JSON.stringify({slot, data_base64: dataBase64, device_id: 'mobile'})});
    if (res.status === 409) { throw new Error('save_conflict: GET the save and retry with its ETag'); }
    if (!res.ok) { throw new Error(`sync -> HTTP ${res.status}`); }
    return {etag: res.headers.get('ETag'), record: await res.json()};
  },
  ocrTranslate: (textHint: string, targetLang = 'pt-BR') =>
    json<{engine: string; is_local_adapter: boolean; source_text: string; translated_text: string; note: string}>(
      '/api/v1/ai/ocr-translate', {method: 'POST', body: JSON.stringify({text_hint: textHint, target_lang: targetLang})}),
  diagnose: (body: {system_id: string; core?: string; bios_status: string; fps?: number}) =>
    json<{severity: string; findings: string[]; recommendations: string[]}>(
      '/api/v1/ai/diagnose', {method: 'POST', body: JSON.stringify(body)}),
};

/** Document-picker abstraction: wire react-native-document-picker (or the
 *  platform picker) here. Returns null until a picker is installed — the UI
 *  says so instead of pretending a file was imported. */
export async function pickUserFile(): Promise<{uri: string; name: string} | null> {
  return null;
}
