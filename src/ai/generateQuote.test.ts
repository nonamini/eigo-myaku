import { describe, expect, it } from 'vitest';
import { generateSentenceAndAnalyze, generateSentenceOnly } from './generateQuote';

const okBody = (obj: unknown): Response =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }), { status: 200 });

describe('generateQuote', () => {
  it('generateSentenceOnly returns text and author', async () => {
    const r = await generateSentenceOnly({
      apiKey: 'k',
      model: 'm',
      fetchImpl: () => Promise.resolve(okBody({ text: 'She glanced at the clock.', author: 'AI' })),
    });
    expect(r).toEqual({ text: 'She glanced at the clock.', author: 'AI' });
  });

  it('generateSentenceAndAnalyze returns original + parsed ProcessOneResult in 1 call', async () => {
    const r = await generateSentenceAndAnalyze({
      apiKey: 'k',
      model: 'm',
      fetchImpl: () =>
        Promise.resolve(
          okBody({
            original: 'He glared at me.',
            aiTranslation: '彼は私を睨みつけた。',
            meaningVerdict: 'none',
            upgradeSuggestion: '',
            words: [
              {
                surface: 'glared',
                lemma: 'glare',
                kind: 'word',
                pos: 'verb',
                jaSummary: '睨みつける',
                coreConceptId: 'concept_visual_perception',
              },
            ],
          }),
        ),
    });
    expect(r.original).toBe('He glared at me.');
    expect(r.result.aiTranslation).toBe('彼は私を睨みつけた。');
    expect(r.result.words[0]?.lemma).toBe('glare');
    expect(r.result.meaningVerdict).toBeNull();
  });
});
