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
});
