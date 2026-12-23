import { describe, expect, it } from 'vitest';
import type { GraphNode, PhrasalVerbNode, WordNode } from '../types';
import { findRustyNodes, isRusty, RUST_THRESHOLD_MS } from './rust';

const now = 1_700_000_000_000;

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
  status: 'unlocked',
  rank: 'normal',
  isExSlot: false,
  isDeepDived: false,
  sentenceIds: [],
  ...over,
});

describe('rust', () => {
  it('treats >= 14 days unlocked nodes as rusty, ignoring fresh, undefined, and locked', () => {
    expect(isRusty(wn('fresh', { lastReviewedAt: now - 1000 }), now)).toBe(false);
    expect(isRusty(wn('unset'), now)).toBe(false);
    expect(isRusty(wn('locked', { status: 'locked', lastReviewedAt: now - RUST_THRESHOLD_MS - 1 }), now)).toBe(false);
    expect(isRusty(wn('old', { lastReviewedAt: now - RUST_THRESHOLD_MS }), now)).toBe(true);
  });

  it('findRustyNodes sorts oldest first including phrasal verbs', () => {
    const older = wn('older', { lastReviewedAt: now - RUST_THRESHOLD_MS - 5000 });
    const newer: PhrasalVerbNode = {
      id: 'phrasal_put_off_verb_1',
      type: 'phrasal_verb',
      lemma: 'put off',
      baseVerbId: 'word_put_verb_1',
      particle: 'off',
      particleCoreJa: '',
      jaSummary: '延期する',
      status: 'unlocked',
      rank: 'normal',
      isDeepDived: false,
      lastReviewedAt: now - RUST_THRESHOLD_MS - 1000,
    };
    const nodes: GraphNode[] = [newer, older, wn('fresh', { lastReviewedAt: now })];
    expect(findRustyNodes(nodes, now).map((n) => n.id)).toEqual(['older', 'phrasal_put_off_verb_1']);
  });
});
