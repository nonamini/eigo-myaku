import type { DailyQuote, QuoteCategory } from '../data/dailyQuotes';

const STORAGE_KEY = 'eigo-myaku.customQuotes';

export class InvalidQuotePackError extends Error {}

export const QUOTE_PACK_PROMPT = [
  'Generate 30 short, natural English sentences for a Japanese learner of English.',
  'Include a mix of:',
  '- everyday sentences rich in manner verbs (glare, mutter, creep, glance) and phrasal verbs (put off, figure out, run into)',
  '- public-domain historical quotes (Seneca, Marcus Aurelius, Mark Twain, etc.)',
  '- classic English proverbs',
  'Do NOT include copyrighted modern song lyrics or book excerpts.',
  'Output ONLY a valid JSON array of objects with this exact schema:',
  '[{"text":"...","author":"...","category":"everyday"|"quote"|"proverb"}]',
].join('\n');

const hashText = (s: string): string => {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h.toString(36);
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export function parseCustomQuotesJson(raw: string): DailyQuote[] {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned) as unknown;
  } catch {
    throw new InvalidQuotePackError('invalid json');
  }
  if (!Array.isArray(parsed)) throw new InvalidQuotePackError('not an array');
  const out: DailyQuote[] = [];
  for (const item of parsed) {
    if (!isRecord(item)) continue;
    const text = str(item.text);
    if (text === '') continue;
    const author = str(item.author) || 'Custom';
    const catRaw = str(item.category);
    const category: QuoteCategory =
      catRaw === 'quote' || catRaw === 'proverb' || catRaw === 'everyday' ? catRaw : 'everyday';
    out.push({ id: `custom_${hashText(text.toLowerCase())}`, text, author, category });
  }
  if (out.length === 0) throw new InvalidQuotePackError('no valid quotes');
  return out;
}

export function loadCustomQuotes(): DailyQuote[] {
  if (typeof localStorage === 'undefined') return [];
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return parseCustomQuotesJson(raw);
  } catch {
    return [];
  }
}

export function addCustomQuotes(items: readonly DailyQuote[]): { added: number; total: number } {
  const existing = loadCustomQuotes();
  const seen = new Set(existing.map((q) => q.text.toLowerCase()));
  const merged = [...existing];
  let added = 0;
  for (const item of items) {
    const key = item.text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
    added++;
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  }
  return { added, total: merged.length };
}

export function clearCustomQuotes(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
}
