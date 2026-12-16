import { describe, expect, it } from 'vitest';
import type { DeepDiveResult } from '../ai/deepDive';
import { parseDeepDive } from '../ai/deepDive';
import type { GraphEdge, GraphNode, WordNode } from '../types';
import { CORE_CONCEPTS } from '../data/coreConcepts';
import { buildWordId } from './identity';
import { buildDeepDive } from './deepDive';
import { computeStats } from './graph';
import { InvalidBackupError, parseBackup } from './backup';

const wn = (lemma: string, status: WordNode['status'] = 'unlocked'): WordNode => ({
  id: buildWordId(lemma, 'verb', 1),
  type: 'word',
  lemma,
  pos: 'verb',
  senseIndex: 1,
  jaSummary: 'ja',
  searchTags: [],
  onomatopoeia: [],
  nuanceNote: '',
  acceptedAliases: [],
  hintMask: '',
  status,
  rank: 'normal',
  isExSlot: false,
  isDeepDived: false,
  sentenceIds: [],
});

const look = wn('look');
const coreEdge: GraphEdge = { id: 'e0', source: look.id, target: 'concept_visual_perception', relation: 'BELONGS_TO_CORE' };

const res: DeepDiveResult = {
  nuanceNote: 'note',
  onomatopoeia: ['ジロッ'],
  searchTags: ['みる'],
  manner: [
    { lemma: 'glare', pos: 'verb', jaSummary: 'g', nuanceNote: '', modifierJa: '+ 怒り', modifierEn: '+ angrily', onomatopoeia: [], aliases: ['glower'] },
    { lemma: 'stare', pos: 'verb', jaSummary: 's', nuanceNote: '', modifierJa: '+ 凝視', modifierEn: '', onomatopoeia: [], aliases: [] },
  ],
  phrasal: [
    { lemma: 'look up', particle: 'up', particleCoreJa: '上へ', jaSummary: '調べる', equivalent: { lemma: 'consult', jaSummary: '参照する', relationJa: '口語⇔フォーマル' } },
  ],
  etymology: [
    { part: 'spect', role: 'root', meaningJa: '見る', formula: 'in- + spect', related: [{ lemma: 'inspect', pos: 'verb', jaSummary: '検査' }] },
  ],
};

describe('buildDeepDive', () => {
  const nodes: GraphNode[] = [...CORE_CONCEPTS, look];
  it('creates locked slots, links, and marks target dived', () => {
    const out = buildDeepDive(look, res, nodes, [coreEdge]);
    const byId = new Map(out.nodes.map((n) => [n.id, n]));
    expect(byId.get(look.id)).toMatchObject({ isDeepDived: true, nuanceNote: 'note', onomatopoeia: ['ジロッ'] });
    expect(byId.get('word_glare_verb_1')).toMatchObject({ status: 'locked', hintMask: 'g____', acceptedAliases: ['glower'] });
    expect(byId.get('phrasal_look_up_verb_1')).toMatchObject({ status: 'locked', particleCoreJa: '上へ' });
    expect(byId.get('morph_spect')).toMatchObject({ type: 'morpheme' });
    const rel = out.edges.map((e) => e.relation);
    expect(rel.filter((r) => r === 'MODIFIED_BY')).toHaveLength(2);
    expect(rel).toContain('PHRASAL_OF');
    expect(rel).toContain('EQUIVALENT_TO');
    expect(rel.filter((r) => r === 'DERIVED_FROM')).toHaveLength(2);
    // new locked words inherit the core link
    expect(out.edges.some((e) => e.source === 'word_glare_verb_1' && e.relation === 'BELONGS_TO_CORE')).toBe(true);
  });

  it('reuses existing words (auto merge) and merges islands', () => {
    const inspect = wn('inspect');
    const all: GraphNode[] = [...CORE_CONCEPTS, look, inspect];
    const before = computeStats(all, []);
    const out = buildDeepDive(look, { ...res, manner: [], phrasal: [] }, all, []);
    const nextNodes = [...all.filter((n) => !out.nodes.some((x) => x.id === n.id)), ...out.nodes];
    const after = computeStats(nextNodes, out.edges);
    expect(out.nodes.filter((n) => n.id === inspect.id)).toHaveLength(0);
    expect(before.islandCount).toBe(2);
    // look -> spect only; inspect is linked to spect by the related list, so they merge
    expect(after.islandCount).toBe(1);
  });

  it('does not duplicate existing edges', () => {
    const first = buildDeepDive(look, res, nodes, [coreEdge]);
    const second = buildDeepDive(look, res, [...nodes.filter((n) => n.id !== look.id), ...first.nodes], [coreEdge, ...first.edges]);
    expect(second.edges).toHaveLength(0);
  });
});

describe('parseDeepDive', () => {
  it('limits sizes and drops invalid rows', () => {
    const r = parseDeepDive({
      nuanceNote: 'n',
      manner: Array.from({ length: 8 }, (_, i) => ({ lemma: `w${i}`, pos: 'verb' })).concat([{ lemma: '', pos: 'verb' }]),
      phrasal: [{ lemma: 'x', particle: '' }],
    });
    expect(r.manner).toHaveLength(5);
    expect(r.phrasal).toHaveLength(0);
  });
});

describe('parseBackup', () => {
  it('accepts valid and rejects invalid data', () => {
    const ok = parseBackup({ version: 1, exportedAt: 1, nodes: [{ id: 'a', type: 'word' }], edges: [], sentences: [] });
    expect(ok.nodes).toHaveLength(1);
    expect(() => parseBackup({ version: 1, nodes: [{ id: 'a', type: 'zzz' }], edges: [], sentences: [] })).toThrow(InvalidBackupError);
    expect(() => parseBackup({ version: 9, nodes: [], edges: [], sentences: [] })).toThrow(InvalidBackupError);
    expect(() => parseBackup('x')).toThrow(InvalidBackupError);
  });
});
