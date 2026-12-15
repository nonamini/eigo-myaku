import type { Rank, WordNode } from '../types';
import { normalizeLemma } from './identity';

export type SolveMode = 'auto' | 'hint' | 'nohint';
export type JudgeResult =
  | { kind: 'correct' }
  | { kind: 'sibling'; nodeId: string }
  | { kind: 'miss' };

/**
 * Local (zero-API) judgement of a typed answer for a locked slot.
 * Matches target lemma / accepted aliases, then other locked siblings in the same group.
 */
export function judgeAnswer(input: string, target: WordNode, lockedSiblings: WordNode[]): JudgeResult {
  const guess = normalizeLemma(input);
  if (guess === '') return { kind: 'miss' };
  const matches = (w: WordNode): boolean =>
    normalizeLemma(w.lemma) === guess || w.acceptedAliases.some((a) => normalizeLemma(a) === guess);
  if (matches(target)) return { kind: 'correct' };
  const sib = lockedSiblings.find((s) => s.id !== target.id && matches(s));
  return sib ? { kind: 'sibling', nodeId: sib.id } : { kind: 'miss' };
}

const ORDER: Record<Rank, number> = { normal: 0, silver: 1, gold: 2 };

export function rankForMode(mode: SolveMode): Rank {
  return mode === 'nohint' ? 'gold' : mode === 'hint' ? 'silver' : 'normal';
}

/** Rank never goes down when a node is unlocked again by an easier mode. */
export function mergeRank(current: Rank, mode: SolveMode): Rank {
  const next = rankForMode(mode);
  return ORDER[next] > ORDER[current] ? next : current;
}

/** Build a hint mask such as `s____` (first letter + underscores). */
export function buildHintMask(lemma: string): string {
  const w = normalizeLemma(lemma);
  return w.length === 0 ? '' : w.charAt(0) + '_'.repeat(w.length - 1);
}
