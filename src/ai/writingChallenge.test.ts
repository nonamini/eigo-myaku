import { describe, expect, it } from 'vitest';
import type { GraphNode, WordNode } from '../types';
import { InvalidAiResponseError } from './schemas';
import { evaluateWriting, parseWritingFeedback, pickChallengeWords } from './writingChallenge';

const wn = (id: string, status: WordNode['status'] = 'unlocked'): WordNode => ({
  id,
  type: 'word',
  lemma: id,
  pos: 'verb',
  senseIndex: 1,
  jaSummary: 'ja',
  searchTags: [],
  onomatopoeia: [],
  nuanceNote: '',
  acceptedAliases: [],
  hintMask: '',
  status,
  rank: 'normal',
  isExSlot: false,
  isDeepDived: false,
  sentenceIds: [],
});

describe('pickChallengeWords', () => {
  it('picks distinct unlocked words up to count and ignores locked', () => {
    const nodes: GraphNode[] = [wn('a'), wn('b'), wn('c'), wn('locked', 'locked')];
    const picked = pickChallengeWords(nodes, 3, () => 0.5);
    expect(picked).toHaveLength(3);
    expect(new Set(picked.map((w) => w.id)).size).toBe(3);
    expect(picked.some((w) => w.id === 'locked')).toBe(false);
  });
});

describe('parseWritingFeedback & evaluateWriting', () => {
  it('parses valid feedback and rejects invalid shapes', () => {
    const fb = parseWritingFeedback({ usedAll: true, naturalness: 'natural', feedbackJa: '良い文です。', improvedEn: 'He glared at me.' });
    expect(fb.naturalness).toBe('natural');
    expect(() => parseWritingFeedback({ naturalness: 'natural' })).toThrow(InvalidAiResponseError);
    expect(() => parseWritingFeedback({ usedAll: true, naturalness: 'natural', feedbackJa: '' })).toThrow(InvalidAiResponseError);
  });

  it('evaluates via fetch', async () => {
    const body = JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ usedAll: true, naturalness: 'natural', feedbackJa: '自然です。', improvedEn: 'I put off the meeting.' }) }] } }],
    });
    const r = await evaluateWriting({
      apiKey: 'k',
      model: 'm',
      targetWords: [wn('put')],
      sentence: 'I put off the meeting.',
      fetchImpl: () => Promise.resolve(new Response(body, { status: 200 })),
    });
    expect(r.usedAll).toBe(true);
    expect(r.improvedEn).toBe('I put off the meeting.');
  });
});
