import type { GraphNode, PhrasalVerbNode, WordNode } from '../types';

export const RUST_THRESHOLD_MS = 14 * 24 * 60 * 60 * 1000;

export function isRusty(node: WordNode | PhrasalVerbNode, now = Date.now()): boolean {
  if (node.status !== 'unlocked') return false;
  if (typeof node.lastReviewedAt !== 'number') return false;
  return now - node.lastReviewedAt >= RUST_THRESHOLD_MS;
}

/** Return unlocked nodes that have not been reviewed for >= 14 days, oldest first. */
export function findRustyNodes(nodes: GraphNode[], now = Date.now()): (WordNode | PhrasalVerbNode)[] {
  return nodes
    .filter((n): n is WordNode | PhrasalVerbNode => (n.type === 'word' || n.type === 'phrasal_verb') && isRusty(n, now))
    .sort((a, b) => (a.lastReviewedAt ?? 0) - (b.lastReviewedAt ?? 0));
}
