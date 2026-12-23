import type { BackupData, GraphEdge, GraphNode, PhrasalVerbNode, Rank, Sentence, WordNode } from '../types';
import type { DailyQuote } from '../data/dailyQuotes';

const RANK_ORDER: Record<Rank, number> = { normal: 0, silver: 1, gold: 2 };
const maxRank = (a: Rank, b: Rank): Rank => (RANK_ORDER[a] >= RANK_ORDER[b] ? a : b);
const unionStr = (a: readonly string[], b: readonly string[]): string[] => [...new Set([...a, ...b])];
const maxTime = (a?: number, b?: number): number | undefined => {
  if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
  return typeof a === 'number' ? a : b;
};

function mergeWord(a: WordNode, b: WordNode): WordNode {
  const lastReviewedAt = maxTime(a.lastReviewedAt, b.lastReviewedAt);
  const memo = a.memo && a.memo.trim() !== '' ? a.memo : b.memo;
  return {
    ...b,
    ...a,
    status: a.status === 'unlocked' || b.status === 'unlocked' ? 'unlocked' : 'locked',
    rank: maxRank(a.rank, b.rank),
    isDeepDived: a.isDeepDived || b.isDeepDived,
    isExSlot: a.isExSlot || b.isExSlot,
    nuanceNote: a.nuanceNote.trim() !== '' ? a.nuanceNote : b.nuanceNote,
    sentenceIds: unionStr(a.sentenceIds, b.sentenceIds),
    searchTags: unionStr(a.searchTags, b.searchTags),
    onomatopoeia: unionStr(a.onomatopoeia, b.onomatopoeia),
    acceptedAliases: unionStr(a.acceptedAliases, b.acceptedAliases),
    ...(memo !== undefined ? { memo } : {}),
    ...(lastReviewedAt !== undefined ? { lastReviewedAt } : {}),
  };
}

function mergePhrasal(a: PhrasalVerbNode, b: PhrasalVerbNode): PhrasalVerbNode {
  const lastReviewedAt = maxTime(a.lastReviewedAt, b.lastReviewedAt);
  return {
    ...b,
    ...a,
    status: a.status === 'unlocked' || b.status === 'unlocked' ? 'unlocked' : 'locked',
    rank: maxRank(a.rank, b.rank),
    isDeepDived: a.isDeepDived || b.isDeepDived,
    particleCoreJa: a.particleCoreJa.trim() !== '' ? a.particleCoreJa : b.particleCoreJa,
    ...(lastReviewedAt !== undefined ? { lastReviewedAt } : {}),
  };
}

function mergeNode(a: GraphNode, b: GraphNode): GraphNode {
  if (a.type === 'word' && b.type === 'word') return mergeWord(a, b);
  if (a.type === 'phrasal_verb' && b.type === 'phrasal_verb') return mergePhrasal(a, b);
  return a;
}

/** Non-destructive union merge of local and remote backups (never loses unlocked progress or higher rank). */
export function mergeBackups(local: BackupData, remote: BackupData): BackupData {
  const nodeMap = new Map<string, GraphNode>();
  for (const n of remote.nodes) nodeMap.set(n.id, n);
  for (const n of local.nodes) {
    const prev = nodeMap.get(n.id);
    nodeMap.set(n.id, prev ? mergeNode(n, prev) : n);
  }

  const edgeMap = new Map<string, GraphEdge>();
  for (const e of remote.edges) edgeMap.set(e.id, e);
  for (const e of local.edges) edgeMap.set(e.id, e);

  const sentMap = new Map<string, Sentence>();
  for (const s of remote.sentences) sentMap.set(s.id, s);
  for (const s of local.sentences) {
    const prev = sentMap.get(s.id);
    sentMap.set(s.id, prev ? { ...prev, ...s, wordIds: unionStr(s.wordIds, prev.wordIds) } : s);
  }

  const quoteMap = new Map<string, DailyQuote>();
  for (const q of [...(remote.customQuotes ?? []), ...(local.customQuotes ?? [])]) {
    const key = q.text.trim().toLowerCase();
    if (key !== '' && !quoteMap.has(key)) quoteMap.set(key, q);
  }
  const customQuotes = [...quoteMap.values()];

  return {
    version: 1,
    exportedAt: Math.max(local.exportedAt, remote.exportedAt, Date.now()),
    nodes: [...nodeMap.values()],
    edges: [...edgeMap.values()],
    sentences: [...sentMap.values()],
    ...(customQuotes.length > 0 ? { customQuotes } : {}),
  };
}
