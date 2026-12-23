import { describe, expect, it } from 'vitest';
import { DAILY_QUOTES, filterUnusedQuotes, getDailyQuote, pickNextQuote } from './dailyQuotes';

describe('dailyQuotes', () => {
  it('has 36 unique entries', () => {
    expect(DAILY_QUOTES).toHaveLength(36);
    expect(new Set(DAILY_QUOTES.map((q) => q.id)).size).toBe(36);
  });

  it('getDailyQuote is deterministic for a given date', () => {
    const d = new Date('2026-12-23T09:00:00Z');
    expect(getDailyQuote(d)).toEqual(getDailyQuote(d));
  });

  it('pickNextQuote returns a different entry and wraps around', () => {
    const first = DAILY_QUOTES[0]!;
    const second = pickNextQuote(first.id);
    expect(second.id).not.toBe(first.id);
    const last = DAILY_QUOTES[DAILY_QUOTES.length - 1]!;
    expect(pickNextQuote(last.id).id).toBe(first.id);
  });

  it('filterUnusedQuotes excludes already-studied sentences case-insensitively', () => {
    const pool = DAILY_QUOTES.slice(0, 3);
    const filtered = filterUnusedQuotes(pool, [pool[0]!.text.toLowerCase(), `  ${pool[2]!.text}  `]);
    expect(filtered.map((q) => q.id)).toEqual([pool[1]!.id]);
  });
});
