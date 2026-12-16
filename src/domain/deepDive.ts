import type { DeepDiveResult } from '../ai/deepDive';
import type { GraphEdge, GraphNode, MorphemeNode, PhrasalVerbNode, Relation, WordNode } from '../types';
import { findWord } from './importWords';
import { buildPhrasalId, buildWordId, normalizeLemma } from './identity';
import { buildHintMask } from './solve';

export interface DeepDiveOutput {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

const slug = (s: string): string => normalizeLemma(s).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

/**
 * Pure merge of an AI deep-dive result into the graph.
 * - Existing words / phrasals / morphemes are reused (auto merge); new ones are created as locked `???`.
 * - New locked words inherit the target's fixed-core links so family progress stays meaningful.
 */
export function buildDeepDive(target: WordNode, res: DeepDiveResult, nodes: GraphNode[], edges: GraphEdge[]): DeepDiveOutput {
  const out = new Map<string, GraphNode>();
  const outEdges = new Map<string, GraphEdge>();
  const haveEdge = new Set(edges.map((e) => e.id));
  const all = (): GraphNode[] => [...nodes.filter((n) => !out.has(n.id)), ...out.values()];

  const link = (source: string, targetId: string, relation: Relation, modifier?: GraphEdge['modifier']) => {
    const id = `edge_${source}_${relation}_${targetId}`;
    if (source === targetId || haveEdge.has(id) || outEdges.has(id)) return;
    outEdges.set(id, { id, source, target: targetId, relation, ...(modifier ? { modifier } : {}) });
  };

  const coreIds = edges.filter((e) => e.relation === 'BELONGS_TO_CORE' && e.source === target.id).map((e) => e.target);

  const ensureWord = (lemma: string, pos: WordNode['pos'], init: Partial<WordNode>): WordNode => {
    const existing = findWord({ surface: lemma, lemma, kind: 'word', pos, jaSummary: '', coreConceptId: null }, all())[0];
    if (existing) return existing;
    const node: WordNode = {
      id: buildWordId(lemma, pos, 1),
      type: 'word',
      lemma: normalizeLemma(lemma),
      pos,
      senseIndex: 1,
      jaSummary: '',
      searchTags: [],
      onomatopoeia: [],
      nuanceNote: '',
      acceptedAliases: [],
      hintMask: buildHintMask(lemma),
      status: 'locked',
      rank: 'normal',
      isExSlot: false,
      isDeepDived: false,
      sentenceIds: [],
      ...init,
    };
    out.set(node.id, node);
    for (const c of coreIds) link(node.id, c, 'BELONGS_TO_CORE');
    return node;
  };

  // 1. Target enrichment
  out.set(target.id, {
    ...target,
    nuanceNote: target.nuanceNote || res.nuanceNote,
    onomatopoeia: target.onomatopoeia.length > 0 ? target.onomatopoeia : res.onomatopoeia,
    searchTags: [...new Set([...target.searchTags, ...res.searchTags])],
    isDeepDived: true,
  });

  // 2. Manner siblings
  for (const m of res.manner) {
    if (normalizeLemma(m.lemma) === normalizeLemma(target.lemma)) continue;
    const w = ensureWord(m.lemma, m.pos, {
      jaSummary: m.jaSummary,
      nuanceNote: m.nuanceNote,
      onomatopoeia: m.onomatopoeia,
      acceptedAliases: m.aliases.filter((a) => normalizeLemma(a) !== normalizeLemma(m.lemma)),
      searchTags: [],
    });
    link(target.id, w.id, 'MODIFIED_BY', { ja: m.modifierJa, en: m.modifierEn });
  }

  // 3. Phrasal verbs (+ equivalent formal verb)
  for (const p of res.phrasal) {
    const pid = buildPhrasalId(p.lemma, 1);
    let phrasal = all().find((n) => n.id === pid);
    if (!phrasal) {
      const node: PhrasalVerbNode = {
        id: pid,
        type: 'phrasal_verb',
        lemma: normalizeLemma(p.lemma),
        baseVerbId: target.id,
        particle: p.particle,
        particleCoreJa: p.particleCoreJa,
        jaSummary: p.jaSummary,
        status: 'locked',
        rank: 'normal',
        isDeepDived: false,
      };
      out.set(pid, node);
      phrasal = node;
    } else if (phrasal.type === 'phrasal_verb' && phrasal.particleCoreJa === '' && p.particleCoreJa !== '') {
      out.set(pid, { ...phrasal, particleCoreJa: p.particleCoreJa });
    }
    link(target.id, pid, 'PHRASAL_OF');
    if (p.equivalent) {
      const eq = ensureWord(p.equivalent.lemma, 'verb', { jaSummary: p.equivalent.jaSummary });
      link(pid, eq.id, 'EQUIVALENT_TO', { ja: p.equivalent.relationJa });
    }
  }

  // 4. Etymology
  for (const e of res.etymology) {
    const mid = `morph_${slug(e.part)}`;
    if (mid === 'morph_') continue;
    if (!all().some((n) => n.id === mid)) {
      const m: MorphemeNode = { id: mid, type: 'morpheme', part: e.part, role: e.role, meaningJa: e.meaningJa };
      out.set(mid, m);
    }
    link(target.id, mid, 'DERIVED_FROM', { formula: e.formula });
    for (const r of e.related) {
      if (normalizeLemma(r.lemma) === normalizeLemma(target.lemma)) continue;
      const w = ensureWord(r.lemma, r.pos, { jaSummary: r.jaSummary });
      link(w.id, mid, 'DERIVED_FROM');
    }
  }

  return { nodes: [...out.values()], edges: [...outEdges.values()] };
}
