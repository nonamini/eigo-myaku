import { describe, expect, it } from 'vitest';
import { EigoMyakuDB } from './db';
import { Repository } from './repository';
import type { WordNode } from '../types';

const word: WordNode = {
  id: 'word_glare_verb_1',
  type: 'word',
  lemma: 'glare',
  pos: 'verb',
  senseIndex: 1,
  jaSummary: 'test',
  searchTags: [],
  onomatopoeia: [],
  nuanceNote: '',
  acceptedAliases: [],
  hintMask: 'g____',
  status: 'unlocked',
  rank: 'normal',
  isExSlot: false,
  isDeepDived: false,
  sentenceIds: [],
};

describe('Repository', () => {
  it('stores and reads nodes', async () => {
    const repo = new Repository(new EigoMyakuDB('test-db'));
    await repo.putNodes([word]);
    expect(await repo.getNode(word.id)).toEqual(word);
    expect(await repo.listNodes()).toHaveLength(1);
  });

  it('importMissing keeps existing progress', async () => {
    const repo = new Repository(new EigoMyakuDB('test-db-import'));
    const unlocked: WordNode = { ...word, id: 'word_x_verb_1', status: 'unlocked', rank: 'gold' };
    await repo.putNodes([unlocked]);
    const res = await repo.importMissing({
      version: 1,
      exportedAt: 0,
      nodes: [{ ...unlocked, status: 'locked', rank: 'normal' }, { ...word, id: 'word_y_verb_1' }],
      edges: [],
      sentences: [],
    });
    expect(res.nodes).toBe(1);
    expect(await repo.getNode(unlocked.id)).toEqual(unlocked);
  });
});
