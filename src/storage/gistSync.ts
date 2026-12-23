import { InvalidBackupError, parseBackup } from '../domain/backup';
import type { BackupData } from '../types';

const TOKEN_KEY = 'eigo-myaku.gistToken';
const GIST_ID_KEY = 'eigo-myaku.gistId';
export const GIST_FILENAME = 'eigo-myaku-backup.json';
export const GIST_DESCRIPTION = 'Eigo-myaku sync backup';
const API = 'https://api.github.com/gists';

export type GistErrorKind = 'no_token' | 'auth' | 'network' | 'http' | 'bad_data';

export class GistSyncError extends Error {
  constructor(
    readonly kind: GistErrorKind,
    message: string,
  ) {
    super(message);
  }
}

export const gistStorage = {
  getToken: (): string => (typeof localStorage === 'undefined' ? '' : (localStorage.getItem(TOKEN_KEY) ?? '')),
  setToken: (v: string): void => {
    if (typeof localStorage === 'undefined') return;
    if (v.trim() === '') localStorage.removeItem(TOKEN_KEY);
    else localStorage.setItem(TOKEN_KEY, v.trim());
  },
  getGistId: (): string => (typeof localStorage === 'undefined' ? '' : (localStorage.getItem(GIST_ID_KEY) ?? '')),
  setGistId: (v: string): void => {
    if (typeof localStorage === 'undefined') return;
    if (v.trim() === '') localStorage.removeItem(GIST_ID_KEY);
    else localStorage.setItem(GIST_ID_KEY, v.trim());
  },
  clear: (): void => {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(GIST_ID_KEY);
  },
};

async function ghFetch(url: string, token: string, init: RequestInit = {}, fetchImpl?: typeof fetch): Promise<Response> {
  if (token.trim() === '') throw new GistSyncError('no_token', 'GitHub token is not set');
  const doFetch = fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch(url, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token.trim()}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new GistSyncError('network', 'Network error');
  }
  if (res.status === 401 || res.status === 403) throw new GistSyncError('auth', `Auth failed (${res.status})`);
  if (!res.ok) throw new GistSyncError('http', `HTTP ${res.status}`);
  return res;
}

export async function findExistingGist(token: string, fetchImpl?: typeof fetch): Promise<string | null> {
  const res = await ghFetch(`${API}?per_page=30`, token, { method: 'GET' }, fetchImpl);
  const list: unknown = await res.json().catch(() => null);
  if (!Array.isArray(list)) return null;
  for (const item of list) {
    if (typeof item !== 'object' || item === null) continue;
    const files = (item as { files?: unknown }).files;
    const id = (item as { id?: unknown }).id;
    if (typeof id === 'string' && typeof files === 'object' && files !== null && GIST_FILENAME in files) {
      return id;
    }
  }
  return null;
}

export async function pullGist(token: string, gistId: string, fetchImpl?: typeof fetch): Promise<BackupData> {
  const res = await ghFetch(`${API}/${encodeURIComponent(gistId)}`, token, { method: 'GET' }, fetchImpl);
  const body: unknown = await res.json().catch(() => null);
  if (typeof body !== 'object' || body === null) throw new GistSyncError('bad_data', 'Invalid gist response');
  const files = (body as { files?: Record<string, { content?: unknown }> }).files;
  const content = files?.[GIST_FILENAME]?.content;
  if (typeof content !== 'string') throw new GistSyncError('bad_data', 'Missing backup file in gist');
  try {
    return parseBackup(JSON.parse(content) as unknown);
  } catch (err) {
    if (err instanceof InvalidBackupError || err instanceof SyntaxError) {
      throw new GistSyncError('bad_data', 'Invalid backup JSON in gist');
    }
    throw err;
  }
}

export async function pushGist(
  token: string,
  gistId: string | null,
  data: BackupData,
  fetchImpl?: typeof fetch,
): Promise<string> {
  const payload = {
    description: GIST_DESCRIPTION,
    public: false,
    files: { [GIST_FILENAME]: { content: JSON.stringify(data) } },
  };
  const isNew = !gistId || gistId.trim() === '';
  const url = isNew ? API : `${API}/${encodeURIComponent(gistId)}`;
  const res = await ghFetch(url, token, { method: isNew ? 'POST' : 'PATCH', body: JSON.stringify(payload) }, fetchImpl);
  const body: unknown = await res.json().catch(() => null);
  const id = typeof body === 'object' && body !== null ? (body as { id?: unknown }).id : null;
  if (typeof id !== 'string' || id === '') throw new GistSyncError('bad_data', 'Missing gist id');
  return id;
}
