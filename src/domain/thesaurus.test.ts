import { describe, expect, it } from 'vitest';
import type { GraphEdge, GraphNode, PhrasalVerbNode, WordNode } from '../types';
import { buildWordId } from './identity';
import { searchThesaurus } from './thesaurus';

const wn = (lemma: string, ja: string, extra: Partial<WordNode> = {}): WordNode => ({
  id: buildWordId(lemma, 'verb', 1),
  type: 'word',
  lemma,
  pos: 'verb',
  senseIndex: 1,
  jaSummary: ja,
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
  ...extra,
});

const look = wn('look', '見る');
const glare = wn('glare', '睨みつける', { searchTags: ['にらむ'], onomatopoeia: ['ジロッと'], nuanceNote: '強い怒りを込めて見る' });
const hidden = wn('stare', 'じっと見る', { status: 'locked' });
const putOff: PhrasalVerbNode = {
  id: 'phrasal_put_off_verb_1', type: 'phrasal_verb', lemma: 'put off', baseVerbId: 'word_put_verb_1', particle: 'off',
  particleCoreJa: '分離・先送り', jaSummary: '延期する', status: 'unlocked', rank: 'normal', isDeepDived: false,
};
const put = wn('put', '置く');
const nodes: GraphNode[] = [look, glare, hidden, putOff, put];
const edges: GraphEdge[] = [{ id: 'e1', source: look.id, target: glare.id, relation: 'MODIFIED_BY', modifier: { ja: '+ 怒り' } }];

const lemmas = (q: string): string[] => searchThesaurus(q, nodes, edges).map((h) => h.node.lemma);

describe('searchThesaurus', () => {
  it('empty query lists unlocked cards alphabetically (no locked)', () => {
    expect(lemmas('')).toEqual(['glare', 'look', 'put', 'put off']);
  });
  it('finds by tag, kana-insensitive onomatopoeia, nuance and ja summary', () => {
    expect(lemmas('にらむ')).toEqual(['glare']);
    expect(lemmas('じろっ')).toEqual(['glare']);
    expect(lemmas('怒り')).toContain('glare');
    expect(lemmas('延期')).toEqual(['put off']);
  });
  it('finds by base verb (siblings via MODIFIED_BY) and by particle', () => {
    const r = searchThesaurus('look', nodes, edges);
    expect(r.map((h) => h.node.lemma)).toEqual(['look', 'glare']);
    expect(r[1]?.fields).toContain('baseVerb');
    expect(lemmas('off')).toEqual(['put off']);
    expect(lemmas('先送り')).toEqual(['put off']);
  });
  it('never returns locked cards', () => {
    expect(lemmas('stare')).toEqual([]);
    expect(lemmas('じっと')).toEqual([]);
  });
});
