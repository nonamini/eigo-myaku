import { describe, expect, it } from 'vitest';
import type { BackupData } from '../types';
import { findExistingGist, GIST_FILENAME, GistSyncError, pullGist, pushGist } from './gistSync';

const sample: BackupData = { version: 1, exportedAt: 1, nodes: [], edges: [], sentences: [] };

describe('gistSync', () => {
  it('findExistingGist locates the backup gist', async () => {
    const fetchImpl: typeof fetch = () =>
      Promise.resolve(new Response(JSON.stringify([{ id: 'g1', files: { [GIST_FILENAME]: {} } }]), { status: 200 }));
    expect(await findExistingGist('tok', fetchImpl)).toBe('g1');
  });

  it('pullGist parses backup JSON and maps auth errors', async () => {
    const fetchOk: typeof fetch = () =>
      Promise.resolve(
        new Response(JSON.stringify({ files: { [GIST_FILENAME]: { content: JSON.stringify(sample) } } }), { status: 200 }),
      );
    expect(await pullGist('tok', 'g1', fetchOk)).toEqual(sample);

    const fetch401: typeof fetch = () => Promise.resolve(new Response('{}', { status: 401 }));
    await expect(pullGist('tok', 'g1', fetch401)).rejects.toMatchObject({ kind: 'auth' });
    await expect(pullGist('', 'g1')).rejects.toBeInstanceOf(GistSyncError);
  });

  it('pushGist creates new secret gist when gistId is null', async () => {
    let method = '';
    const fetchImpl: typeof fetch = (_u, init) => {
      method = init?.method ?? '';
      return Promise.resolve(new Response(JSON.stringify({ id: 'new_g' }), { status: 201 }));
    };
    expect(await pushGist('tok', null, sample, fetchImpl)).toBe('new_g');
    expect(method).toBe('POST');
  });
});
