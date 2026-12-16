import type { Pos } from '../types';

export function normalizeLemma(lemma: string): string {
  return lemma.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Build a word node id from lemma + pos + senseIndex (avoids homograph collisions). */
export function buildWordId(lemma: string, pos: Pos, senseIndex: number): string {
  return `word_${normalizeLemma(lemma).replace(/ /g, '_')}_${pos}_${senseIndex}`;
}

export function buildPhrasalId(lemma: string, senseIndex: number): string {
  return `phrasal_${normalizeLemma(lemma).replace(/ /g, '_')}_verb_${senseIndex}`;
}
