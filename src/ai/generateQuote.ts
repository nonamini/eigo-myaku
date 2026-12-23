import { CORE_CONCEPTS } from '../data/coreConcepts';
import { generateJson } from './gemini';
import { InvalidAiResponseError, PROCESS_ONE_SCHEMA, parseProcessOne, type ProcessOneResult } from './schemas';

export interface GeneratedSentence {
  text: string;
  author: string;
}

const SENTENCE_ONLY_SCHEMA = {
  type: 'OBJECT',
  properties: {
    text: { type: 'STRING' },
    author: { type: 'STRING' },
  },
  required: ['text', 'author'],
} as const;

const SENTENCE_AND_ANALYZE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    original: { type: 'STRING' },
    ...PROCESS_ONE_SCHEMA.properties,
  },
  required: ['original', ...PROCESS_ONE_SCHEMA.required],
} as const;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** Mode A: Generate 1 English sentence only (for self-translation). */
export async function generateSentenceOnly(args: {
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
}): Promise<GeneratedSentence> {
  const prompt = [
    'Generate ONE short, natural English sentence (10-18 words) for a Japanese learner of English.',
    'Prefer vivid manner verbs (e.g. glare, mutter, creep, glance) or common phrasal verbs (e.g. put off, figure out, run into).',
    'Set author to "AI".',
  ].join('\n');
  const json = await generateJson({
    apiKey: args.apiKey,
    model: args.model,
    prompt,
    schema: SENTENCE_ONLY_SCHEMA,
    fetchImpl: args.fetchImpl,
  });
  if (!isRecord(json)) throw new InvalidAiResponseError('not an object');
  const text = str(json.text);
  if (text === '') throw new InvalidAiResponseError('missing text');
  return { text, author: str(json.author) || 'AI' };
}

/** Mode B: Generate 1 English sentence AND translate + extract words in a single API call. */
export async function generateSentenceAndAnalyze(args: {
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
}): Promise<{ original: string; result: ProcessOneResult }> {
  const cores = CORE_CONCEPTS.map((c) => `${c.id}: ${c.labelJa}`).join('\n');
  const prompt = [
    'You are a vocabulary coach for a Japanese learner of English.',
    '1. Generate ONE short, natural English sentence (10-18 words) rich in manner verbs or phrasal verbs, and put it in "original".',
    '2. Translate it into natural Japanese in "aiTranslation".',
    '3. Set meaningVerdict to "none" and upgradeSuggestion to an empty string.',
    '4. Extract the notable English words and phrasal verbs of "original" (skip trivial function words). For each, set coreConceptId to one id from the list below, or empty string if none fits.',
    'Core concepts:',
    cores,
  ].join('\n');
  const json = await generateJson({
    apiKey: args.apiKey,
    model: args.model,
    prompt,
    schema: SENTENCE_AND_ANALYZE_SCHEMA,
    fetchImpl: args.fetchImpl,
  });
  if (!isRecord(json)) throw new InvalidAiResponseError('not an object');
  const original = str(json.original);
  if (original === '') throw new InvalidAiResponseError('missing original');
  const parsed = parseProcessOne(json);
  return {
    original,
    result: { ...parsed, meaningVerdict: null, upgradeSuggestion: null },
  };
}
