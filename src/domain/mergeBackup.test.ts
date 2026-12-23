import { describe, expect, it } from 'vitest';
import type { BackupData, WordNode } from '../types';
import { mergeBackups } from './mergeBackup';

const wn = (id: string, over: Partial<WordNode> = {}): WordNode => ({
  id,
  type: 'word',
  lemma: id,
  pos: 'verb',
  senseIndex: 1,
  jaSummary: 'ja',
  searchTags: [],
  onomatopoeia: [],
  nuanceNote: '',
  acceptedAliases: [],
  hintMask: '',
  status: 'locked',
  rank: 'normal',
  isExSlot: false,
  isDeepDived: false,
  sentenceIds: [],
  ...over,
});

describe('mergeBackups', () => {
  it('merges unlocked status, highest rank, arrays, memo, and latest review timestamp', () => {
    const local: BackupData = {
      version: 1,
      exportedAt: 100,
      nodes: [wn('a', { status: 'unlocked', rank: 'silver', sentenceIds: ['s1'], memo: 'local memo', lastReviewedAt: 200 })],
      edges: [{ id: 'e1', source: 'a', target: 'b', relation: 'MODIFIED_BY' }],
      sentences: [{ id: 's1', direction: 'en_to_ja', original: 'hi', aiTranslation: 'やあ', wordIds: ['a'], createdAt: 1 }],
    };
    const remote: BackupData = {
      version: 1,
      exportedAt: 150,
      nodes: [
        wn('a', { status: 'locked', rank: 'gold', isDeepDived: true, sentenceIds: ['s2'], lastReviewedAt: 500 }),
        wn('b', { status: 'unlocked' }),
      ],
      edges: [{ id: 'e2', source: 'b', target: 'c', relation: 'DERIVED_FROM' }],
      sentences: [{ id: 's1', direction: 'en_to_ja', original: 'hi', aiTranslation: 'やあ', wordIds: ['b'], createdAt: 1 }],
    };

    const merged = mergeBackups(local, remote);
    expect(merged.nodes).toHaveLength(2);
    const a = merged.nodes.find((n) => n.id === 'a') as WordNode;
    expect(a.status).toBe('unlocked');
    expect(a.rank).toBe('gold');
    expect(a.isDeepDived).toBe(true);
    expect(a.memo).toBe('local memo');
    expect(a.lastReviewedAt).toBe(500);
    expect(a.sentenceIds).toEqual(['s1', 's2']);
    expect(merged.edges).toHaveLength(2);
    expect(merged.sentences[0]?.wordIds).toEqual(['a', 'b']);
  });

  it('merges and deduplicates customQuotes by text', () => {
    const local: BackupData = {
      version: 1,
      exportedAt: 100,
      nodes: [],
      edges: [],
      sentences: [],
      customQuotes: [{ id: 'c1', text: 'He glanced at me.', author: 'Custom', category: 'everyday' }],
    };
    const remote: BackupData = {
      version: 1,
      exportedAt: 200,
      nodes: [],
      edges: [],
      sentences: [],
      customQuotes: [
        { id: 'c1_dup', text: 'he glanced at me.', author: 'Custom', category: 'everyday' },
        { id: 'c2', text: 'She put off the trip.', author: 'Custom', category: 'everyday' },
      ],
    };
    const merged = mergeBackups(local, remote);
    expect(merged.customQuotes).toHaveLength(2);
    expect(merged.customQuotes?.map((q) => q.text)).toEqual(['he glanced at me.', 'She put off the trip.']);
  });
});
