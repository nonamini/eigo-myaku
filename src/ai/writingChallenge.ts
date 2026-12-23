import type { GraphNode, PhrasalVerbNode, WordNode } from '../types';
import { generateJson } from './gemini';
import { InvalidAiResponseError } from './schemas';

export type ChallengeWord = WordNode | PhrasalVerbNode;
export type Naturalness = 'natural' | 'awkward' | 'incorrect';

export interface WritingFeedback {
  usedAll: boolean;
  naturalness: Naturalness;
  feedbackJa: string;
  improvedEn: string;
}

/** Pick up to `count` distinct unlocked words/phrasal verbs at random. */
export function pickChallengeWords(nodes: GraphNode[], count = 3, rng = Math.random): ChallengeWord[] {
  const pool = nodes.filter(
    (n): n is ChallengeWord => (n.type === 'word' || n.type === 'phrasal_verb') && n.status === 'unlocked',
  );
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    const swap = copy[j];
    if (tmp && swap) {
      copy[i] = swap;
      copy[j] = tmp;
    }
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export const WRITING_SCHEMA = {
  type: 'OBJECT',
  properties: {
    usedAll: { type: 'BOOLEAN' },
    naturalness: { type: 'STRING', enum: ['natural', 'awkward', 'incorrect'] },
    feedbackJa: { type: 'STRING' },
    improvedEn: { type: 'STRING' },
  },
  required: ['usedAll', 'naturalness', 'feedbackJa', 'improvedEn'],
} as const;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export function parseWritingFeedback(value: unknown): WritingFeedback {
  if (!isRecord(value) || typeof value.usedAll !== 'boolean') {
    throw new InvalidAiResponseError('bad writing feedback');
  }
  const natRaw = str(value.naturalness);
  const naturalness: Naturalness =
    natRaw === 'natural' || natRaw === 'awkward' || natRaw === 'incorrect' ? natRaw : 'awkward';
  const feedbackJa = str(value.feedbackJa);
  const improvedEn = str(value.improvedEn);
  if (feedbackJa === '') throw new InvalidAiResponseError('missing feedback');
  return { usedAll: value.usedAll, naturalness, feedbackJa, improvedEn };
}

export function buildWritingPrompt(targetWords: ChallengeWord[], sentence: string): string {
  const list = targetWords.map((w) => `- ${w.lemma} (${w.jaSummary})`).join('\n');
  return [
    'You are an English writing coach for a Japanese learner.',
    'The learner tried to write one natural English sentence using ALL of the following target words (inflections are fine):',
    list,
    'Evaluate:',
    '1. usedAll: true if all target words are used with their intended sense, else false.',
    '2. naturalness: "natural", "awkward", or "incorrect".',
    '3. feedbackJa: concise Japanese feedback (1-2 sentences) on nuance, collocation, and any missing word.',
    '4. improvedEn: a natural, idiomatic English version using the same target words.',
    '--- Learner sentence ---',
    sentence.trim(),
  ].join('\n');
}

export async function evaluateWriting(args: {
  apiKey: string;
  model: string;
  targetWords: ChallengeWord[];
  sentence: string;
  fetchImpl?: typeof fetch;
}): Promise<WritingFeedback> {
  const json = await generateJson({
    apiKey: args.apiKey,
    model: args.model,
    prompt: buildWritingPrompt(args.targetWords, args.sentence),
    schema: WRITING_SCHEMA,
    fetchImpl: args.fetchImpl,
  });
  return parseWritingFeedback(json);
}
