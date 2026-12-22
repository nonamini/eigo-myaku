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

export interface Continent {
  id: string;
  nodeIds: string[];
  size: number;
}

/** Group unlocked words/phrasal verbs into continents sorted by size descending. */
export function computeContinents(nodes: GraphNode[], edges: GraphEdge[]): Continent[] {
  return computeComponents(nodes, edges)
    .map((ids) => {
      const sorted = [...ids].sort();
      return { id: sorted[0] ?? '', nodeIds: sorted, size: sorted.length };
    })
    .sort((a, b) => b.size - a.size || a.id.localeCompare(b.id));
}

export interface MissingLinkHint {
  kind: 'locked_bridge' | 'shared_core';
  focusNodeId: string;
  targetLabel: string;
  pairLabels: [string, string];
}

const labelOf = (n: GraphNode): string =>
  n.type === 'word' || n.type === 'phrasal_verb' ? n.lemma : n.type === 'concept' ? n.labelJa : n.part;

/**
 * Find up to 5 pairs of separate continents that are one step away from merging:
 * 1) A locked `???` slot whose neighbors (or shared morpheme) touch 2+ continents.
 * 2) A fixed core concept with unlocked members in 2+ continents.
 */
export function findMissingLinks(nodes: GraphNode[], edges: GraphEdge[]): MissingLinkHint[] {
  const continents = computeContinents(nodes, edges);
  const continentOf = new Map<string, string>();
  for (const c of continents) {
    for (const id of c.nodeIds) continentOf.set(id, c.id);
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    const a = adj.get(e.source) ?? [];
    a.push(e.target);
    adj.set(e.source, a);
    const b = adj.get(e.target) ?? [];
    b.push(e.source);
    adj.set(e.target, b);
  }

  const hints: MissingLinkHint[] = [];
  const seenPairs = new Set<string>();
  const addHint = (c1: string, c2: string, hint: MissingLinkHint) => {
    const key = [c1, c2].sort().join('|');
    if (seenPairs.has(key) || hints.length >= 5) return;
    seenPairs.add(key);
    hints.push(hint);
  };

  // 1. Locked bridge slots
  for (const n of nodes) {
    if ((n.type !== 'word' && n.type !== 'phrasal_verb') || n.status !== 'locked') continue;
    const touched = new Map<string, GraphNode>();
    for (const nid of adj.get(n.id) ?? []) {
      const peer = byId.get(nid);
      if (!peer) continue;
      if (peer.type === 'morpheme') {
        for (const mid of adj.get(peer.id) ?? []) {
          const cid = continentOf.get(mid);
          const mNode = byId.get(mid);
          if (cid && mNode && !touched.has(cid)) touched.set(cid, mNode);
        }
      } else {
        const cid = continentOf.get(nid);
        if (cid && !touched.has(cid)) touched.set(cid, peer);
      }
    }
    if (touched.size >= 2) {
      const entries = [...touched.entries()];
      const first = entries[0];
      const second = entries[1];
      if (first && second) {
        addHint(first[0], second[0], {
          kind: 'locked_bridge',
          focusNodeId: first[1].id,
          targetLabel: '???',
          pairLabels: [labelOf(first[1]), labelOf(second[1])],
        });
      }
    }
  }

  // 2. Shared core concepts
  for (const n of nodes) {
    if (n.type !== 'concept') continue;
    const touched = new Map<string, GraphNode>();
    for (const nid of adj.get(n.id) ?? []) {
      const cid = continentOf.get(nid);
      const member = byId.get(nid);
      if (cid && member && !touched.has(cid)) touched.set(cid, member);
    }
    if (touched.size >= 2) {
      const entries = [...touched.entries()];
      const first = entries[0];
      const second = entries[1];
      if (first && second) {
        addHint(first[0], second[0], {
          kind: 'shared_core',
          focusNodeId: first[1].id,
          targetLabel: n.labelJa,
          pairLabels: [labelOf(first[1]), labelOf(second[1])],
        });
      }
    }
  }

  return hints;
}
