export type QuoteCategory = 'quote' | 'proverb' | 'everyday';

export interface DailyQuote {
  id: string;
  text: string;
  author: string;
  category: QuoteCategory;
}

/** Public-domain quotes, classic proverbs, and original everyday sentences rich in manner/phrasal verbs. */
export const DAILY_QUOTES: readonly DailyQuote[] = [
  // Public-domain historical quotes
  { id: 'q01', text: 'We suffer more often in imagination than in reality.', author: 'Seneca', category: 'quote' },
  { id: 'q02', text: 'Waste no more time arguing about what a good person should be. Be one.', author: 'Marcus Aurelius', category: 'quote' },
  { id: 'q03', text: 'Well done is better than well said.', author: 'Benjamin Franklin', category: 'quote' },
  { id: 'q04', text: 'Do not wait for the iron to be hot; make it hot by striking.', author: 'William Butler Yeats', category: 'quote' },
  { id: 'q05', text: 'Knowing is not enough; we must apply. Willing is not enough; we must do.', author: 'Johann Wolfgang von Goethe', category: 'quote' },
  { id: 'q06', text: 'The secret of getting ahead is getting started.', author: 'Mark Twain', category: 'quote' },
  { id: 'q07', text: 'Quality is not an act, it is a habit.', author: 'Aristotle', category: 'quote' },
  { id: 'q08', text: 'No act of kindness, no matter how small, is ever wasted.', author: 'Aesop', category: 'quote' },
  { id: 'q09', text: 'Luck is what happens when preparation meets opportunity.', author: 'Seneca', category: 'quote' },
  { id: 'q10', text: 'He who has a why to live can bear almost any how.', author: 'Friedrich Nietzsche', category: 'quote' },
  { id: 'q11', text: 'Simplicity is about subtracting the obvious and adding the meaningful.', author: 'Ralph Waldo Emerson', category: 'quote' },
  { id: 'q12', text: 'It is not length of life, but depth of life.', author: 'Ralph Waldo Emerson', category: 'quote' },

  // Classic English proverbs
  { id: 'p01', text: 'Actions speak louder than words.', author: 'Proverb', category: 'proverb' },
  { id: 'p02', text: 'Every cloud has a silver lining.', author: 'Proverb', category: 'proverb' },
  { id: 'p03', text: 'Do not put off until tomorrow what you can do today.', author: 'Proverb', category: 'proverb' },
  { id: 'p04', text: 'A stitch in time saves nine.', author: 'Proverb', category: 'proverb' },
  { id: 'p05', text: 'Look before you leap.', author: 'Proverb', category: 'proverb' },
  { id: 'p06', text: 'Rome was not built in a day.', author: 'Proverb', category: 'proverb' },
  { id: 'p07', text: 'Still waters run deep.', author: 'Proverb', category: 'proverb' },
  { id: 'p08', text: 'Where there is a will, there is a way.', author: 'Proverb', category: 'proverb' },
  { id: 'p09', text: 'You cannot judge a book by its cover.', author: 'Proverb', category: 'proverb' },
  { id: 'p10', text: 'Make hay while the sun shines.', author: 'Proverb', category: 'proverb' },
  { id: 'p11', text: 'Strike while the iron is hot.', author: 'Proverb', category: 'proverb' },
  { id: 'p12', text: 'Fortune favors the bold.', author: 'Proverb', category: 'proverb' },

  // Original everyday sentences (manner verbs & phrasal verbs)
  { id: 'e01', text: 'She glanced at her watch and hurried out of the room.', author: 'Everyday', category: 'everyday' },
  { id: 'e02', text: 'We had to put off the outdoor event because of the sudden downpour.', author: 'Everyday', category: 'everyday' },
  { id: 'e03', text: 'He stared at the blank page, trying to figure out how to begin.', author: 'Everyday', category: 'everyday' },
  { id: 'e04', text: 'I ran into an old friend while picking up groceries near the station.', author: 'Everyday', category: 'everyday' },
  { id: 'e05', text: 'The cat peeked out from behind the sofa and crept toward the door.', author: 'Everyday', category: 'everyday' },
  { id: 'e06', text: 'They called off the meeting after sorting out the main issue by email.', author: 'Everyday', category: 'everyday' },
  { id: 'e07', text: 'She muttered under her breath as she flipped through the thick manual.', author: 'Everyday', category: 'everyday' },
  { id: 'e08', text: 'Do not give up easily; keep at it until the pieces fall into place.', author: 'Everyday', category: 'everyday' },
  { id: 'e09', text: 'He shrugged off the criticism and carried on with his plan.', author: 'Everyday', category: 'everyday' },
  { id: 'e10', text: 'We stumbled upon a quiet cafe tucked away in a narrow alley.', author: 'Everyday', category: 'everyday' },
  { id: 'e11', text: 'She jotted down a few ideas before they slipped her mind.', author: 'Everyday', category: 'everyday' },
  { id: 'e12', text: 'The children burst out laughing when the dog chased its own tail.', author: 'Everyday', category: 'everyday' },
];

export function getAllQuotes(custom: readonly DailyQuote[] = []): readonly DailyQuote[] {
  return custom.length === 0 ? DAILY_QUOTES : [...DAILY_QUOTES, ...custom];
}

export function filterUnusedQuotes(pool: readonly DailyQuote[], usedOriginals: readonly string[]): DailyQuote[] {
  const used = new Set(usedOriginals.map((s) => s.trim().toLowerCase()).filter((s) => s !== ''));
  return pool.filter((q) => !used.has(q.text.trim().toLowerCase()));
}

export function getDailyQuote(date = new Date(), pool: readonly DailyQuote[] = DAILY_QUOTES): DailyQuote {
  const list = pool.length > 0 ? pool : DAILY_QUOTES;
  const key = date.toISOString().slice(0, 10);
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const picked = list[hash % list.length];
  return picked ?? list[0]!;
}

export function pickNextQuote(currentId: string, pool: readonly DailyQuote[] = DAILY_QUOTES): DailyQuote {
  const list = pool.length > 0 ? pool : DAILY_QUOTES;
  const idx = list.findIndex((q) => q.id === currentId);
  const next = list[(idx + 1) % list.length];
  return next ?? list[0]!;
}
