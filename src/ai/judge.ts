import type { Pos, WordNode } from '../types';
import { generateJson } from './gemini';
import { InvalidAiResponseError } from './schemas';

export interface JudgeResult {
  valid: boolean;
  lemma: string;
  pos: Pos;
  jaSummary: string;
  nuanceNote: string;
  /** Japanese hint on how the still-hidden word differs from the typed one (never spells it out). */
  diffHint: string;
}

export const JUDGE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    valid: { type: 'BOOLEAN' },
    lemma: { type: 'STRING' },
    pos: { type: 'STRING', enum: ['verb', 'noun', 'adjective', 'adverb', 'preposition', 'other'] },
    jaSummary: { type: 'STRING' },
    nuanceNote: { type: 'STRING' },
    diffHint: { type: 'STRING' },
  },
  required: ['valid', 'lemma', 'pos', 'jaSummary', 'nuanceNote', 'diffHint'],
} as const;

export interface JudgeContext {
  parentLemma: string | null;
  modifierJa: string;
  target: WordNode;
  input: string;
}

export function buildJudgePrompt(c: JudgeContext): string {
  return [
    'A Japanese learner of English is filling a hidden vocabulary slot ("???") and typed an answer that does not match the expected word.',
    'Decide whether the typed word is a real English word that also fits the slot reasonably well (a valid alternative answer).',
    c.parentLemma ? `Parent word: "${c.parentLemma}".` : 'There is no parent word.',
    `Slot meaning: ${c.target.jaSummary}${c.modifierJa ? ` (${c.modifierJa})` : ''}.`,
    `Expected hidden word (NEVER reveal or spell it in your output): "${c.target.lemma}".`,
    `Learner typed: "${c.input.trim()}".`,
    'If valid is true: give the lowercase base form as lemma, its pos, a short Japanese jaSummary, a Japanese nuanceNote, and a Japanese diffHint (one sentence) describing how the hidden word differs in nuance from the typed word, without naming the hidden word or its spelling.',
    'If valid is false: set valid false, keep lemma as typed, and leave the other fields as empty strings.',
  ].join('\n');
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const s = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const POS_LIST: readonly Pos[] = ['verb', 'noun', 'adjective', 'adverb', 'preposition', 'other'];

export function parseJudge(value: unknown): JudgeResult {
  if (!isRecord(value) || typeof value.valid !== 'boolean') throw new InvalidAiResponseError('bad judge response');
  const lemma = s(value.lemma).toLowerCase();
  if (value.valid && lemma === '') throw new InvalidAiResponseError('missing lemma');
  return {
    valid: value.valid,
    lemma,
    pos: POS_LIST.find((p) => p === s(value.pos)) ?? 'other',
    jaSummary: s(value.jaSummary),
    nuanceNote: s(value.nuanceNote),
    diffHint: s(value.diffHint),
  };
}

export async function runJudge(args: { apiKey: string; model: string; context: JudgeContext; fetchImpl?: typeof fetch }): Promise<JudgeResult> {
  const json = await generateJson({
    apiKey: args.apiKey,
    model: args.model,
    prompt: buildJudgePrompt(args.context),
    schema: JUDGE_SCHEMA,
    fetchImpl: args.fetchImpl,
  });
  return parseJudge(json);
}
