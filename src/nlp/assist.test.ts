import { describe, expect, it } from 'vitest';
import type { GraphNode, PhrasalVerbNode, WordNode } from '../types';
import { buildWordId } from '../domain/identity';
import { annotateEnglish, radarJapanese } from './assist';
import { loadLemmatizer } from './lemmatize';

const wn = (lemma: string, ja: string, extra: Partial<WordNode> = {}): WordNode => ({
  id: buildWordId(lemma, 'verb', 1),
  type: 'word',
  lemma,
  pos: 'verb',
  senseIndex: 1,
  jaSummary: ja,
  searchTags: [],
  onomatopoeia: [],
  nuanceNote: '',
  acceptedAliases: [],
  hintMask: '',
  status: 'unlocked',
  rank: 'normal',
  isExSlot: false,
  isDeepDived: false,
  sentenceIds: [],
  ...extra,
});

describe('lemmatizer (compromise)', { timeout: 60000 }, () => {
  it('returns base-form candidates', async () => {
    const lem = await loadLemmatizer();
    expect(lem('looked')).toContain('look');
    expect(lem('glances')).toContain('glance');
    expect(lem('putting')).toContain('put');
  });
});

describe('annotateEnglish', () => {
  const identity = (t: string): string[] => [t];
  const glare = wn('glare', '睨みつける', { onomatopoeia: ['ジロッと'] });
  const nodes: GraphNode[] = [glare, wn('locked', 'x', { status: 'locked' })];

  it('adds ruby only to known (unlocked) words and keeps text intact', () => {
    const toks = annotateEnglish('He glare, locked.', nodes, identity);
    expect(toks.map((t) => t.text).join('')).toBe('He glare, locked.');
    expect(toks.find((t) => t.text === 'glare')?.ruby).toBe('睨みつける ジロッと');
    expect(toks.find((t) => t.text === 'locked')?.ruby).toBeNull();
  });

  it('uses lemma candidates to match inflected forms', async () => {
    const lem = await loadLemmatizer();
    const toks = annotateEnglish('She glares at him', [wn('glare', 'g')], lem);
    expect(toks.find((t) => t.text === 'glares')?.ruby).toBe('g');
  });

  it('detects phrasal verb candidates incl. separable pronoun', async () => {
    const lem = await loadLemmatizer();
    const a = annotateEnglish('Please look it up.', [], lem);
    expect(a.filter((t) => t.phrasal === 'look up')).toHaveLength(2);
    const b = annotateEnglish('He put off the trip', [], lem);
    expect(b.filter((t) => t.phrasal === 'put off')).toHaveLength(2);
    const c = annotateEnglish('Look at the sky', [], lem);
    expect(c.filter((t) => t.phrasal === 'look at')).toHaveLength(2);
  });

  it('ruby for a known phrasal verb card goes on the verb', () => {
    const p: PhrasalVerbNode = {
      id: 'phrasal_put_off_verb_1', type: 'phrasal_verb', lemma: 'put off', baseVerbId: '', particle: 'off', particleCoreJa: '',
      jaSummary: '延期する', status: 'unlocked', rank: 'normal', isDeepDived: false,
    };
    const toks = annotateEnglish('put off', [p], identity);
    expect(toks[0]?.ruby).toBe('延期する');
  });
});

describe('radarJapanese', () => {
  const glare = wn('glare', '睨みつける', { searchTags: ['にらむ', '怒り'], onomatopoeia: ['ジロッと'] });
  const stare = wn('stare', 'じっと見つめる', { status: 'locked' });
  it('matches by search tag, onomatopoeia (kana-insensitive) and verb stem; ignores locked', () => {
    expect(radarJapanese('彼は私をにらむ', [glare, stare]).map((h) => h.node.lemma)).toEqual(['glare']);
    expect(radarJapanese('ジロッと見た', [glare]).map((h) => h.node.lemma)).toEqual(['glare']);
    expect(radarJapanese('じろっと見た', [glare])).toHaveLength(1);
    expect(radarJapanese('睨みつけた', [glare])).toHaveLength(1);
    expect(radarJapanese('じっと見つめた', [stare])).toHaveLength(0);
    expect(radarJapanese('', [glare])).toEqual([]);
  });
});
