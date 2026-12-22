import { describe, expect, it } from 'vitest';
import { buildWordId } from './identity';
import { computeContinents, computeStats, connectionCount, detectMerge, findMissingLinks } from './graph';
import { buildHintMask, judgeAnswer, mergeRank } from './solve';
import type { GraphEdge, GraphNode, MorphemeNode, WordNode } from '../types';

const w = (lemma: string, status: WordNode['status'] = 'unlocked', aliases: string[] = []): WordNode => ({
  id: buildWordId(lemma, 'verb', 1),
  type: 'word',
  lemma,
  pos: 'verb',
  senseIndex: 1,
  jaSummary: '',
  searchTags: [],
  onomatopoeia: [],
  nuanceNote: '',
  acceptedAliases: aliases,
  hintMask: buildHintMask(lemma),
  status,
  rank: 'normal',
  isExSlot: false,
  isDeepDived: false,
  sentenceIds: [],
});
const e = (a: WordNode | MorphemeNode, b: WordNode | MorphemeNode): GraphEdge => ({
  id: `${a.id}->${b.id}`,
  source: a.id,
  target: b.id,
  relation: 'MODIFIED_BY',
});
const morph: MorphemeNode = { id: 'morph_spect', type: 'morpheme', part: 'spect', role: 'root', meaningJa: '' };

describe('identity', () => {
  it('separates senses and pos', () => {
    expect(buildWordId('Look', 'verb', 1)).toBe('word_look_verb_1');
    expect(buildWordId('look', 'noun', 1)).not.toBe(buildWordId('look', 'verb', 1));
  });
});

describe('graph stats', () => {
  const a = w('look');
  const b = w('glare');
  const c = w('inspect');
  const d = w('respect');
  it('counts islands and largest continent, ignoring locked', () => {
    const nodes: GraphNode[] = [a, b, c, w('stare', 'locked')];
    expect(computeStats(nodes, [e(a, b)])).toEqual({ unlockedCount: 3, islandCount: 2, largestContinent: 2 });
  });
  it('morpheme bridges two words into one continent', () => {
    const nodes: GraphNode[] = [c, d, morph];
    const before = computeStats(nodes, []);
    const after = computeStats(nodes, [e(c, morph), e(d, morph)]);
    expect(before.islandCount).toBe(2);
    expect(after).toEqual({ unlockedCount: 2, islandCount: 1, largestContinent: 2 });
    expect(detectMerge(before, after).merged).toBe(true);
  });
  it('adding an isolated word is not a merge', () => {
    const before = computeStats([a], []);
    const after = computeStats([a, b], []);
    expect(detectMerge(before, after).merged).toBe(false);
  });
  it('connectionCount excludes concepts', () => {
    expect(connectionCount(a.id, [e(a, b)], [a, b])).toBe(1);
  });
  it('computeContinents sorts by size descending', () => {
    const cons = computeContinents([a, b, c], [e(a, b)]);
    expect(cons.map((x) => x.size)).toEqual([2, 1]);
  });
  it('findMissingLinks detects locked bridge and shared core', () => {
    const locked = w('spectate', 'locked');
    const nodes: GraphNode[] = [a, c, locked, morph];
    const edges: GraphEdge[] = [
      e(a, locked),
      e(locked, morph),
      e(c, morph),
    ];
    const hints = findMissingLinks(nodes, edges);
    expect(hints).toHaveLength(1);
    expect(hints[0]?.kind).toBe('locked_bridge');

    const core = { id: 'concept_visual_perception', type: 'concept' as const, labelJa: '見る', isFixedCore: true as const };
    const coreHints = findMissingLinks([a, b, core], [
      { id: 'c1', source: a.id, target: core.id, relation: 'BELONGS_TO_CORE' },
      { id: 'c2', source: b.id, target: core.id, relation: 'BELONGS_TO_CORE' },
    ]);
    expect(coreHints).toHaveLength(1);
    expect(coreHints[0]?.kind).toBe('shared_core');
    expect(coreHints[0]?.targetLabel).toBe('見る');
  });
});

describe('solve', () => {
  const glare = w('glare', 'locked', ['glower']);
  const stare = w('stare', 'locked');
  it('matches lemma, alias, sibling, miss', () => {
    expect(judgeAnswer(' Glare ', glare, [stare])).toEqual({ kind: 'correct' });
    expect(judgeAnswer('glower', glare, [stare])).toEqual({ kind: 'correct' });
    expect(judgeAnswer('stare', glare, [stare])).toEqual({ kind: 'sibling', nodeId: stare.id });
    expect(judgeAnswer('scowl', glare, [stare])).toEqual({ kind: 'miss' });
    expect(judgeAnswer('', glare, [stare])).toEqual({ kind: 'miss' });
  });
  it('rank never downgrades', () => {
    expect(mergeRank('normal', 'hint')).toBe('silver');
    expect(mergeRank('gold', 'hint')).toBe('gold');
    expect(mergeRank('silver', 'nohint')).toBe('gold');
  });
  it('hint mask', () => {
    expect(buildHintMask('stare')).toBe('s____');
  });
});
