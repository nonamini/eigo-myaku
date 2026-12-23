import { describe, expect, it } from 'vitest';
import { InvalidQuotePackError, parseCustomQuotesJson } from './customQuotes';

describe('parseCustomQuotesJson', () => {
  it('parses valid array and applies defaults', () => {
    const res = parseCustomQuotesJson(
      JSON.stringify([
        { text: 'She glanced at the clock.', author: 'AI', category: 'everyday' },
        { text: 'Actions speak louder.' },
        { text: '   ' },
      ]),
    );
    expect(res).toHaveLength(2);
    expect(res[0]?.category).toBe('everyday');
    expect(res[1]).toMatchObject({ author: 'Custom', category: 'everyday' });
    expect(res[0]?.id.startsWith('custom_')).toBe(true);
  });

  it('strips markdown code fences before parsing', () => {
    const res = parseCustomQuotesJson('```json\n[{"text":"He put off the trip.","author":"AI","category":"everyday"}]\n```');
    expect(res).toHaveLength(1);
    expect(res[0]?.text).toBe('He put off the trip.');
  });

  it('rejects invalid JSON, non-arrays, and empty packs', () => {
    expect(() => parseCustomQuotesJson('{bad')).toThrow(InvalidQuotePackError);
    expect(() => parseCustomQuotesJson('{}')).toThrow(InvalidQuotePackError);
    expect(() => parseCustomQuotesJson('[]')).toThrow(InvalidQuotePackError);
  });
});
