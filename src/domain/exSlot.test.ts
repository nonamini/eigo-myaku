import { describe, expect, it } from 'vitest';
import { parseJudge, buildJudgePrompt, runJudge } from '../ai/judge';
import type { JudgeResult } from '../ai/judge';
import { InvalidAiResponseError } from '../ai/schemas';
import type { GraphEdge, GraphNode, WordNode } from '../types';
import { buildWordId } from './identity';
import { buildExSlot } from './exSlot';

const wn = (lemma: string, status: WordNode['status'], extra: Partial<WordNode> = {}): WordNode => ({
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
  ...extra,
});

const look = wn('look', 'unlocked');
const glare = wn('glare', 'locked');
const edges: GraphEdge[] = [
  { id: 'e1', source: look.id, target: glare.id, relation: 'MODIFIED_BY', modifier: { ja: '+ 怒り' } },
  { id: 'e2', source: glare.id, target: 'concept_visual_perception', relation: 'BELONGS_TO_CORE' },
];
const verdict: JudgeResult = { valid: true, lemma: 'scowl', pos: 'verb', jaSummary: 'しかめ面で見る', nuanceNote: 'n', diffHint: '表情より視線の鋭さに焦点がある' };

describe('buildExSlot', () => {
  const nodes: GraphNode[] = [look, glare];
  it('adds a parallel EX word, keeps the original ???, copies parent and core links', () => {
    const out = buildExSlot(glare, verdict, nodes, edges);
    expect(out.nodes).toHaveLength(1);
    expect(out.nodes[0]).toMatchObject({ lemma: 'scowl', isExSlot: true, status: 'unlocked', memo: verdict.diffHint });
    expect(out.nodes.some((n) => n.id === glare.id)).toBe(false);
    expect(out.edges.map((e) => `${e.source}>${e.relation}>${e.target}`).sort()).toEqual(
      [`${look.id}>MODIFIED_BY>word_scowl_verb_1`, 'word_scowl_verb_1>BELONGS_TO_CORE>concept_visual_perception'].sort(),
    );
    expect(out.edges.find((e) => e.relation === 'MODIFIED_BY')?.modifier?.ja).toBe('+ 怒り');
  });

  it('links to an existing word instead of duplicating it', () => {
    const scowl = wn('scowl', 'unlocked');
    const out = buildExSlot(glare, verdict, [...nodes, scowl], edges);
    expect(out.nodes).toHaveLength(0);
    expect(out.exId).toBe(scowl.id);
    expect(out.edges.some((e) => e.target === scowl.id && e.relation === 'MODIFIED_BY')).toBe(true);
  });

  it('never overwrites the original slot when the verdict equals it', () => {
    const out = buildExSlot(glare, { ...verdict, lemma: 'glare' }, nodes, edges);
    expect(out.nodes).toHaveLength(0);
    expect(out.edges).toHaveLength(0);
  });

  it('is idempotent on edges', () => {
    const first = buildExSlot(glare, verdict, nodes, edges);
    const second = buildExSlot(glare, verdict, [...nodes, ...first.nodes], [...edges, ...first.edges]);
    expect(second.edges).toHaveLength(0);
  });
});

describe('judge ai', () => {
  it('parses and validates', () => {
    expect(parseJudge({ valid: true, lemma: 'Scowl', pos: 'verb', jaSummary: 'x', nuanceNote: '', diffHint: 'h' }).lemma).toBe('scowl');
    expect(parseJudge({ valid: false, lemma: 'xx' }).valid).toBe(false);
    expect(() => parseJudge({ lemma: 'a' })).toThrow(InvalidAiResponseError);
    expect(() => parseJudge({ valid: true, lemma: '' })).toThrow(InvalidAiResponseError);
  });
  it('prompt tells the model not to reveal the hidden word', () => {
    const p = buildJudgePrompt({ parentLemma: 'look', modifierJa: '+ 怒り', target: glare, input: 'scowl' });
    expect(p).toContain('NEVER reveal');
    expect(p).toContain('"scowl"');
  });
  it('runs through fetch', async () => {
    const body = JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ valid: true, lemma: 'scowl', pos: 'verb', jaSummary: 'a', nuanceNote: 'b', diffHint: 'c' }) }] } }] });
    const r = await runJudge({
      apiKey: 'k',
      model: 'm',
      context: { parentLemma: null, modifierJa: '', target: glare, input: 'scowl' },
      fetchImpl: () => Promise.resolve(new Response(body, { status: 200 })),
    });
    expect(r.valid).toBe(true);
  });
});
