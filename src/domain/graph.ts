import type { GraphEdge, GraphNode } from '../types';

export interface FrontierStats {
  unlockedCount: number;
  islandCount: number;
  largestContinent: number;
}

const isCounted = (n: GraphNode): boolean =>
  (n.type === 'word' || n.type === 'phrasal_verb') && n.status === 'unlocked';

/**
 * Connected components over unlocked words / phrasal verbs.
 * Morphemes act as bridges (not counted); fixed core concepts and locked nodes are ignored.
 */
export function computeComponents(nodes: GraphNode[], edges: GraphEdge[]): string[][] {
  const active = new Map<string, GraphNode>();
  for (const n of nodes) {
    if (isCounted(n) || n.type === 'morpheme') active.set(n.id, n);
  }
  const parent = new Map<string, string>();
  for (const id of active.keys()) parent.set(id, id);
  const find = (x: string): string => {
    let r = x;
    for (;;) {
      const p = parent.get(r);
      if (p === undefined || p === r) break;
      r = p;
    }
    return r;
  };
  for (const e of edges) {
    if (!active.has(e.source) || !active.has(e.target)) continue;
    parent.set(find(e.source), find(e.target));
  }
  const groups = new Map<string, string[]>();
  for (const [id, n] of active) {
    if (!isCounted(n)) continue;
    const root = find(id);
    const g = groups.get(root);
    if (g) g.push(id);
    else groups.set(root, [id]);
  }
  return [...groups.values()];
}

export function computeStats(nodes: GraphNode[], edges: GraphEdge[]): FrontierStats {
  const comps = computeComponents(nodes, edges);
  return {
    unlockedCount: comps.reduce((s, c) => s + c.length, 0),
    islandCount: comps.length,
    largestContinent: comps.reduce((m, c) => Math.max(m, c.length), 0),
  };
}

export interface MergeEvent {
  islandsBefore: number;
  islandsAfter: number;
  merged: boolean;
}

/** A merge happened when island count dropped while no fewer words are unlocked. */
export function detectMerge(before: FrontierStats, after: FrontierStats): MergeEvent {
  const newWords = after.unlockedCount - before.unlockedCount;
  const expected = before.islandCount + Math.max(newWords, 0);
  return {
    islandsBefore: before.islandCount,
    islandsAfter: after.islandCount,
    merged: after.islandCount < expected,
  };
}

/** Count of distinct neighbours (any node type except fixed core) for the card badge. */
export function connectionCount(nodeId: string, edges: GraphEdge[], nodes: GraphNode[]): number {
  const concept = new Set(nodes.filter((n) => n.type === 'concept').map((n) => n.id));
  const peers = new Set<string>();
  for (const e of edges) {
    const other = e.source === nodeId ? e.target : e.target === nodeId ? e.source : null;
    if (other && !concept.has(other)) peers.add(other);
  }
  return peers.size;
}
