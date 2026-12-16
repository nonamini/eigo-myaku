import type { Pos } from '../types';
import { CORE_CONCEPTS } from '../data/coreConcepts';

export type Direction = 'en_to_ja' | 'ja_to_en';
export type MeaningVerdict = 'pass' | 'close' | 'wrong';

export interface ExtractedWord {
  surface: string;
  lemma: string;
  kind: 'word' | 'phrasal_verb';
  pos: Pos;
  jaSummary: string;
  coreConceptId: string | null;
}

export interface ProcessOneResult {
  aiTranslation: string;
  meaningVerdict: MeaningVerdict | null;
  upgradeSuggestion: string | null;
  words: ExtractedWord[];
}

/** Gemini structured-output schema (OpenAPI subset). */
export const PROCESS_ONE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    aiTranslation: { type: 'STRING' },
    meaningVerdict: { type: 'STRING', enum: ['pass', 'close', 'wrong', 'none'] },
    upgradeSuggestion: { type: 'STRING' },
    words: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          surface: { type: 'STRING' },
          lemma: { type: 'STRING' },
          kind: { type: 'STRING', enum: ['word', 'phrasal_verb'] },
          pos: { type: 'STRING', enum: ['verb', 'noun', 'adjective', 'adverb', 'preposition', 'other'] },
          jaSummary: { type: 'STRING' },
          coreConceptId: { type: 'STRING' },
        },
        required: ['surface', 'lemma', 'kind', 'pos', 'jaSummary', 'coreConceptId'],
      },
    },
  },
  required: ['aiTranslation', 'meaningVerdict', 'upgradeSuggestion', 'words'],
} as const;

const POS_VALUES: readonly Pos[] = ['verb', 'noun', 'adjective', 'adverb', 'preposition', 'other'];
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export class InvalidAiResponseError extends Error {}

/** Validate an unknown JSON value into ProcessOneResult. Unknown core ids become null. */
export function parseProcessOne(value: unknown): ProcessOneResult {
  if (!isRecord(value)) throw new InvalidAiResponseError('not an object');
  const aiTranslation = str(value.aiTranslation);
  if (aiTranslation === '') throw new InvalidAiResponseError('missing translation');

  const verdictRaw = str(value.meaningVerdict);
  const meaningVerdict: MeaningVerdict | null =
    verdictRaw === 'pass' || verdictRaw === 'close' || verdictRaw === 'wrong' ? verdictRaw : null;
  const upgrade = str(value.upgradeSuggestion);

  const coreIds = new Set(CORE_CONCEPTS.map((c) => c.id));
  const words: ExtractedWord[] = [];
  if (Array.isArray(value.words)) {
    for (const w of value.words) {
      if (!isRecord(w)) continue;
      const lemma = str(w.lemma);
      if (lemma === '') continue;
      const pos = POS_VALUES.find((p) => p === str(w.pos)) ?? 'other';
      const core = str(w.coreConceptId);
      words.push({
        surface: str(w.surface) || lemma,
        lemma,
        kind: str(w.kind) === 'phrasal_verb' ? 'phrasal_verb' : 'word',
        pos,
        jaSummary: str(w.jaSummary),
        coreConceptId: coreIds.has(core) ? core : null,
      });
    }
  }
  return { aiTranslation, meaningVerdict, upgradeSuggestion: upgrade === '' ? null : upgrade, words };
}
