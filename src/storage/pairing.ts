import { gistStorage } from './gistSync';
import { settingsStorage } from './settings';

export interface PairingPayload {
  geminiApiKey?: string;
  geminiModel?: string;
  gistToken?: string;
  gistId?: string;
}

const PREFIX = '#setup=';

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodePairingHash(payload: PairingPayload): string {
  return `${PREFIX}${toBase64Url(JSON.stringify(payload))}`;
}

export function decodePairingHash(hash: string): PairingPayload | null {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    const parsed: unknown = JSON.parse(fromBase64Url(hash.slice(PREFIX.length))) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return null;
    const rec = parsed as Record<string, unknown>;
    const str = (k: string): string | undefined =>
      typeof rec[k] === 'string' && rec[k].trim() !== '' ? rec[k].trim() : undefined;
    const out: PairingPayload = {};
    const gk = str('geminiApiKey');
    const gm = str('geminiModel');
    const gt = str('gistToken');
    const gi = str('gistId');
    if (gk) out.geminiApiKey = gk;
    if (gm) out.geminiModel = gm;
    if (gt) out.gistToken = gt;
    if (gi) out.gistId = gi;
    return Object.keys(out).length === 0 ? null : out;
  } catch {
    return null;
  }
}

export function buildPairingUrl(): string {
  const payload: PairingPayload = {};
  const gk = settingsStorage.getApiKey();
  const gm = settingsStorage.getModel();
  const gt = gistStorage.getToken();
  const gi = gistStorage.getGistId();
  if (gk) payload.geminiApiKey = gk;
  if (gm) payload.geminiModel = gm;
  if (gt) payload.gistToken = gt;
  if (gi) payload.gistId = gi;
  return `${window.location.origin}${window.location.pathname}${encodePairingHash(payload)}`;
}

/**
 * If the URL hash contains `#setup=...`, import keys/tokens into localStorage
 * and immediately strip the hash from the address bar.
 */
export function applyPairingFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const payload = decodePairingHash(window.location.hash);
  if (!payload) return false;
  if (payload.geminiApiKey) settingsStorage.setApiKey(payload.geminiApiKey);
  if (payload.geminiModel) settingsStorage.setModel(payload.geminiModel);
  if (payload.gistToken) gistStorage.setToken(payload.gistToken);
  if (payload.gistId) gistStorage.setGistId(payload.gistId);
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return true;
}
