import type { GraphNode, PhrasalVerbNode, WordNode } from '../types';
import { PHRASAL_PARTICLES, SEPARABLE_OBJECTS } from '../data/phrasalVerbs';
import { normalizeLemma } from '../domain/identity';

/** Returns possible base forms of a lowercase English token (includes the token itself). */
export type LemmaFn = (token: string) => string[];

export interface AssistToken {
  text: string;
  isWord: boolean;
  /** Japanese gloss shown as ruby when the word is already in the user's DB. */
  ruby: string | null;
  nodeId: string | null;
  /** Phrasal verb candidate this token belongs to, e.g. "look up". */
  phrasal: string | null;
}

const WORD_RE = /([A-Za-z]+(?:['’][A-Za-z]+)?)/;

const isUnlockedWord = (n: GraphNode): n is WordNode => n.type === 'word' && n.status === 'unlocked';
const isUnlockedPhrasal = (n: GraphNode): n is PhrasalVerbNode => n.type === 'phrasal_verb' && n.status === 'unlocked';

const gloss = (n: WordNode | PhrasalVerbNode): string => {
  const o = n.type === 'word' ? n.onomatopoeia[0] : undefined;
  return o ? `${n.jaSummary} ${o}` : n.jaSummary;
};

/** Split English text into tokens and attach ruby (known words) and phrasal-verb candidates. */
export function annotateEnglish(text: string, nodes: GraphNode[], lemmasOf: LemmaFn): AssistToken[] {
  const known = new Map<string, WordNode>();
  for (const n of nodes) if (isUnlockedWord(n) && !known.has(normalizeLemma(n.lemma))) known.set(normalizeLemma(n.lemma), n);
  const knownPhrasal = new Map<string, PhrasalVerbNode>();
  for (const n of nodes) if (isUnlockedPhrasal(n)) knownPhrasal.set(normalizeLemma(n.lemma), n);

  const tokens: AssistToken[] = text
    .split(WORD_RE)
    .filter((s) => s !== '')
    .map((s) => ({ text: s, isWord: WORD_RE.test(s), ruby: null, nodeId: null, phrasal: null }));

  const wordIdx = tokens.map((t, i) => (t.isWord ? i : -1)).filter((i) => i >= 0);
  const lemmas = new Map<number, string[]>(wordIdx.map((i) => [i, lemmasOf((tokens[i]?.text ?? '').toLowerCase())]));

  // 1. Known word ruby
  for (const i of wordIdx) {
    const t = tokens[i];
    if (!t) continue;
    for (const l of lemmas.get(i) ?? []) {
      const n = known.get(normalizeLemma(l));
      if (n) {
        t.ruby = gloss(n);
        t.nodeId = n.id;
        break;
      }
    }
  }

  // 2. Phrasal verb candidates: verb + particle, optionally with one pronoun in between.
  for (let k = 0; k < wordIdx.length; k++) {
    const i = wordIdx[k];
    if (i === undefined) continue;
    const base = (lemmas.get(i) ?? []).find((l) => PHRASAL_PARTICLES[l] !== undefined);
    if (!base) continue;
    const particles = PHRASAL_PARTICLES[base] ?? [];
    for (const gap of [0, 1]) {
      const j = wordIdx[k + 1 + gap];
      if (j === undefined) break;
      if (gap === 1) {
        const mid = tokens[wordIdx[k + 1] ?? -1];
        if (!mid || !SEPARABLE_OBJECTS.has(mid.text.toLowerCase())) break;
      }
      const pt = tokens[j];
      if (pt && particles.includes(pt.text.toLowerCase())) {
        const phrasal = `${base} ${pt.text.toLowerCase()}`;
        const first = tokens[i];
        if (first) first.phrasal = phrasal;
        pt.phrasal = phrasal;
        const kp = knownPhrasal.get(phrasal);
        if (kp && first) {
          first.ruby = gloss(kp);
          first.nodeId = kp.id;
        }
        break;
      }
    }
  }
  return tokens;
}

/* ---------- Japanese -> English radar ---------- */

export const toHiragana = (s: string): string =>
  s.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/\s+/g, '');

const VERB_ENDINGS = /[るうくぐすつぬぶむ]$/;

/** Keys used to loosely match a card against Japanese text. */
export function cardKeys(n: WordNode | PhrasalVerbNode): string[] {
  const keys: string[] = [];
  const summary = toHiragana(n.jaSummary).replace(/する$/, '');
  if (summary.length >= 2) keys.push(summary);
  if (summary.length >= 3 && VERB_ENDINGS.test(summary)) keys.push(summary.slice(0, -1));
  if (n.type === 'word') {
    for (const k of [...n.searchTags, ...n.onomatopoeia]) {
      const h = toHiragana(k);
      if (h.length >= 2) keys.push(h);
    }
  }
  return [...new Set(keys)];
}

export interface RadarHit {
  node: WordNode | PhrasalVerbNode;
  matched: string;
}

/** Unlocked cards that loosely match the Japanese text (substring on hiragana-normalised keys). */
export function radarJapanese(text: string, nodes: GraphNode[]): RadarHit[] {
  const hay = toHiragana(text);
  if (hay.length < 2) return [];
  const hits: RadarHit[] = [];
  for (const n of nodes) {
    if (!isUnlockedWord(n) && !isUnlockedPhrasal(n)) continue;
    const matched = cardKeys(n)
      .filter((k) => hay.includes(k))
      .sort((a, b) => b.length - a.length)[0];
    if (matched) hits.push({ node: n, matched });
  }
  return hits.sort((a, b) => b.matched.length - a.matched.length);
}
