import { describe, expect, it } from 'vitest';
import type { ExtractedWord } from '../ai/schemas';
import type { GraphNode, WordNode } from '../types';
import { CORE_CONCEPTS } from '../data/coreConcepts';
import { buildWordId } from './identity';
import { buildImport, classify, joinPhrasal } from './importWords';

const ex = (lemma: string, over: Partial<ExtractedWord> = {}): ExtractedWord => ({
  surface: lemma,
  lemma,
  kind: 'word',
  pos: 'verb',
  jaSummary: 'ja',
  coreConceptId: 'concept_visual_perception',
  ...over,
});
const wn = (lemma: string, status: WordNode['status'], aliases: string[] = []): WordNode => ({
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
  hintMask: '',
  status,
  rank: 'normal',
  isExSlot: false,
  isDeepDived: false,
  sentenceIds: [],
});
const concepts: GraphNode[] = [...CORE_CONCEPTS];
const sent = { id: 's1' };

describe('classify', () => {
  const nodes: GraphNode[] = [wn('look', 'unlocked'), wn('glare', 'locked', ['glower'])];
  it('detects new / known / hidden (also via alias)', () => {
    expect(classify(ex('walk'), nodes)).toBe('new');
    expect(classify(ex('look'), nodes)).toBe('known');
    expect(classify(ex('glare'), nodes)).toBe('hidden');
    expect(classify(ex('glower'), nodes)).toBe('hidden');
  });
});

describe('buildImport', () => {
  it('creates new word with core edge and sentence link', () => {
    const r = buildImport([ex('glance')], concepts, [], sent);
    expect(r.nodes).toHaveLength(1);
    expect(r.nodes[0]).toMatchObject({ id: 'word_glance_verb_1', status: 'unlocked', sentenceIds: ['s1'] });
    expect(r.edges).toHaveLength(1);
    expect(r.edges[0]?.relation).toBe('BELONGS_TO_CORE');
    expect(r.wordIds).toEqual(['word_glance_verb_1']);
  });

  it('auto-unlocks a hidden slot instead of duplicating', () => {
    const r = buildImport([ex('glower')], [...concepts, wn('glare', 'locked', ['glower'])], [], sent);
    expect(r.nodes).toHaveLength(1);
    expect(r.nodes[0]).toMatchObject({ id: 'word_glare_verb_1', status: 'unlocked' });
  });

  it('checked known word becomes a new sense', () => {
    const r = buildImport([ex('look')], [...concepts, wn('look', 'unlocked')], [], sent);
    expect(r.nodes[0]).toMatchObject({ id: 'word_look_verb_2', senseIndex: 2 });
  });

  it('joins phrasal verb and links base verb only when it exists', () => {
    const joined = joinPhrasal(ex('look'), ex('up', { pos: 'adverb' }));
    expect(joined).toMatchObject({ kind: 'phrasal_verb', lemma: 'look up' });
    const withBase = buildImport([joined], [...concepts, wn('look', 'unlocked')], [], sent);
    const p = withBase.nodes.find((n) => n.type === 'phrasal_verb');
    expect(p).toMatchObject({ id: 'phrasal_look_up_verb_1', particle: 'up', baseVerbId: 'word_look_verb_1' });
    expect(withBase.edges.some((e) => e.relation === 'PHRASAL_OF')).toBe(true);
    const noBase = buildImport([joined], concepts, [], sent);
    expect(noBase.edges.some((e) => e.relation === 'PHRASAL_OF')).toBe(false);
  });

  it('does not duplicate an existing core edge', () => {
    const hidden = wn('glance', 'locked');
    const existing = { id: 'edge_word_glance_verb_1_BELONGS_TO_CORE_concept_visual_perception', source: hidden.id, target: 'concept_visual_perception', relation: 'BELONGS_TO_CORE' as const };
    const r = buildImport([ex('glance')], [...concepts, hidden], [existing], sent);
    expect(r.edges).toHaveLength(0);
    expect(r.nodes[0]).toMatchObject({ status: 'unlocked' });
  });
});
