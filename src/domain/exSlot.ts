import type { JudgeResult } from '../ai/judge';
import type { GraphEdge, GraphNode, WordNode } from '../types';
import { buildWordId } from './identity';
import { findWord } from './importWords';
import { buildHintMask } from './solve';

export interface ExSlotOutput {
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** The id of the EX word (new or already existing). */
  exId: string;
}

/**
 * Add an unexpected-but-valid answer as a parallel EX slot.
 * The original locked `???` stays untouched. The EX word gets the same parent link(s) and core link(s).
 */
export function buildExSlot(target: WordNode, verdict: JudgeResult, nodes: GraphNode[], edges: GraphEdge[]): ExSlotOutput {
  const existing = findWord({ surface: verdict.lemma, lemma: verdict.lemma, kind: 'word', pos: verdict.pos, jaSummary: '', coreConceptId: null }, nodes)[0];
  const haveEdge = new Set(edges.map((e) => e.id));
  const outNodes: GraphNode[] = [];
  const outEdges: GraphEdge[] = [];

  if (existing?.id === target.id) return { nodes: [], edges: [], exId: target.id };

  let ex: WordNode;
  if (existing && existing.id !== target.id) {
    ex = existing.status === 'locked' ? { ...existing, status: 'unlocked' } : existing;
    if (ex !== existing) outNodes.push(ex);
  } else {
    ex = {
      id: buildWordId(verdict.lemma, verdict.pos, 1),
      type: 'word',
      lemma: verdict.lemma,
      pos: verdict.pos,
      senseIndex: 1,
      jaSummary: verdict.jaSummary,
      searchTags: [],
      onomatopoeia: [],
      nuanceNote: verdict.nuanceNote,
      acceptedAliases: [],
      hintMask: buildHintMask(verdict.lemma),
      status: 'unlocked',
      rank: 'normal',
      isExSlot: true,
      isDeepDived: false,
      sentenceIds: [],
      memo: verdict.diffHint,
    };
    outNodes.push(ex);
  }

  for (const e of edges) {
    if (e.target !== target.id || (e.relation !== 'MODIFIED_BY' && e.relation !== 'EQUIVALENT_TO')) continue;
    const id = `edge_${e.source}_${e.relation}_${ex.id}`;
    if (e.source !== ex.id && !haveEdge.has(id)) outEdges.push({ ...e, id, target: ex.id });
  }
  for (const e of edges) {
    if (e.source !== target.id || e.relation !== 'BELONGS_TO_CORE') continue;
    const id = `edge_${ex.id}_BELONGS_TO_CORE_${e.target}`;
    if (!haveEdge.has(id)) outEdges.push({ ...e, id, source: ex.id });
  }
  return { nodes: outNodes, edges: outEdges, exId: ex.id };
}
