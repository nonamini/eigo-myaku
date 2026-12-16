import { CORE_CONCEPTS } from '../data/coreConcepts';
import type { Direction } from './schemas';

/** Prompt for AI processing 1: translation, 2-axis judgement, word extraction. */
export function buildProcessOnePrompt(original: string, direction: Direction, userTranslation: string): string {
  const cores = CORE_CONCEPTS.map((c) => `${c.id}: ${c.labelJa}`).join('\n');
  const hasUser = userTranslation.trim() !== '';
  const dirText =
    direction === 'en_to_ja' ? 'The original is English. Translate it into natural Japanese.' : 'The original is Japanese. Translate it into natural English.';
  return [
    'You are a vocabulary coach for a Japanese learner of English.',
    dirText,
    'Prefer precise manner verbs and phrasal verbs when they fit the context.',
    hasUser
      ? 'The learner wrote their own translation. Set meaningVerdict to pass, close or wrong (ignore minor article/grammar slips). In upgradeSuggestion, give ONE short Japanese note on a more precise word that would raise vocabulary resolution (e.g. glare instead of look angrily); use an empty string if none.'
      : 'The learner gave no translation: set meaningVerdict to "none" and upgradeSuggestion to an empty string.',
    'Extract the notable English words and phrasal verbs of the sentence (skip trivial function words). Identify the sense in context. For each, set coreConceptId to exactly one id from the list below, or an empty string if none fits.',
    'Core concepts:',
    cores,
    '--- Original ---',
    original.trim(),
    '--- Learner translation ---',
    hasUser ? userTranslation.trim() : '(none)',
  ].join('\n');
}
