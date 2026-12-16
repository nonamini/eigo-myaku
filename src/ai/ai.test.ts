import { describe, expect, it } from 'vitest';
import { GeminiError } from './gemini';
import { processOne } from './processOne';
import { parseProcessOne, InvalidAiResponseError } from './schemas';

const okBody = (obj: unknown): Response =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }), { status: 200 });

const sample = {
  aiTranslation: 'He glared at me.',
  meaningVerdict: 'close',
  upgradeSuggestion: 'glare',
  words: [
    { surface: 'glared', lemma: 'glare', kind: 'word', pos: 'verb', jaSummary: 'x', coreConceptId: 'concept_visual_perception' },
    { surface: 'at', lemma: '', kind: 'word', pos: 'preposition', jaSummary: '', coreConceptId: '' },
    { surface: 'foo', lemma: 'foo', kind: 'word', pos: 'weird', jaSummary: '', coreConceptId: 'concept_unknown' },
  ],
};

describe('parseProcessOne', () => {
  it('validates, drops empty lemmas, nulls unknown core ids', () => {
    const r = parseProcessOne(sample);
    expect(r.words).toHaveLength(2);
    expect(r.words[0]?.coreConceptId).toBe('concept_visual_perception');
    expect(r.words[1]).toMatchObject({ pos: 'other', coreConceptId: null });
    expect(r.meaningVerdict).toBe('close');
  });
  it('rejects bad shapes', () => {
    expect(() => parseProcessOne(null)).toThrow(InvalidAiResponseError);
    expect(() => parseProcessOne({ words: [] })).toThrow(InvalidAiResponseError);
  });
});

describe('processOne', () => {
  const base = { apiKey: 'k', model: 'm', original: 'o', direction: 'ja_to_en' as const };
  it('returns parsed result and sends key header', async () => {
    let header = '';
    const fetchImpl: typeof fetch = (_url, init) => {
      header = new Headers(init?.headers).get('x-goog-api-key') ?? '';
      return Promise.resolve(okBody(sample));
    };
    const r = await processOne({ ...base, userTranslation: 'He looked angrily.', fetchImpl });
    expect(header).toBe('k');
    expect(r.upgradeSuggestion).toBe('glare');
  });
  it('drops verdict without user translation', async () => {
    const r = await processOne({ ...base, userTranslation: '  ', fetchImpl: () => Promise.resolve(okBody(sample)) });
    expect(r.meaningVerdict).toBeNull();
    expect(r.upgradeSuggestion).toBeNull();
  });
  it('maps errors', async () => {
    const f = (status: number): typeof fetch => () => Promise.resolve(new Response('{}', { status }));
    await expect(processOne({ ...base, userTranslation: '', fetchImpl: f(429) })).rejects.toMatchObject({ kind: 'rate_limit' });
    await expect(processOne({ ...base, userTranslation: '', fetchImpl: f(403) })).rejects.toMatchObject({ kind: 'invalid_key' });
    await expect(processOne({ ...base, apiKey: '', userTranslation: '' })).rejects.toBeInstanceOf(GeminiError);
  });
});
