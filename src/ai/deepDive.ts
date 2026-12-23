import type { Pos, WordNode } from '../types';
import { generateJson } from './gemini';
import { InvalidAiResponseError } from './schemas';

export interface MannerItem {
  lemma: string;
  pos: Pos;
  jaSummary: string;
  nuanceNote: string;
  modifierJa: string;
  modifierEn: string;
  onomatopoeia: string[];
  aliases: string[];
}

export interface PhrasalItem {
  lemma: string;
  particle: string;
  particleCoreJa: string;
  jaSummary: string;
  equivalent: { lemma: string; jaSummary: string; relationJa: string } | null;
}

export interface EtymologyItem {
  part: string;
  role: 'prefix' | 'root' | 'suffix';
  meaningJa: string;
  formula: string;
  related: { lemma: string; pos: Pos; jaSummary: string }[];
}

export interface DeepDiveResult {
  nuanceNote: string;
  onomatopoeia: string[];
  searchTags: string[];
  manner: MannerItem[];
  phrasal: PhrasalItem[];
  etymology: EtymologyItem[];
}

const STR = { type: 'STRING' } as const;
const STRS = { type: 'ARRAY', items: STR } as const;
const POS = { type: 'STRING', enum: ['verb', 'noun', 'adjective', 'adverb', 'preposition', 'other'] } as const;

export const DEEP_DIVE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    nuanceNote: STR,
    onomatopoeia: STRS,
    searchTags: STRS,
    manner: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { lemma: STR, pos: POS, jaSummary: STR, nuanceNote: STR, modifierJa: STR, modifierEn: STR, onomatopoeia: STRS, aliases: STRS },
        required: ['lemma', 'pos', 'jaSummary', 'nuanceNote', 'modifierJa', 'modifierEn', 'onomatopoeia', 'aliases'],
      },
    },
    phrasal: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          lemma: STR,
          particle: STR,
          particleCoreJa: STR,
          jaSummary: STR,
          equivalentLemma: STR,
          equivalentJa: STR,
          equivalentRelationJa: STR,
        },
        required: ['lemma', 'particle', 'particleCoreJa', 'jaSummary', 'equivalentLemma', 'equivalentJa', 'equivalentRelationJa'],
      },
    },
    etymology: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          part: STR,
          role: { type: 'STRING', enum: ['prefix', 'root', 'suffix'] },
          meaningJa: STR,
          formula: STR,
          related: {
            type: 'ARRAY',
            items: { type: 'OBJECT', properties: { lemma: STR, pos: POS, jaSummary: STR }, required: ['lemma', 'pos', 'jaSummary'] },
          },
        },
        required: ['part', 'role', 'meaningJa', 'formula', 'related'],
      },
    },
  },
  required: ['nuanceNote', 'onomatopoeia', 'searchTags', 'manner', 'phrasal', 'etymology'],
} as const;

export function buildDeepDivePrompt(target: WordNode): string {
  return [
    'You are a vocabulary coach for a Japanese learner of English. Expand the network around ONE word, using only standard vocabulary up to roughly CEFR B2 / Eiken pre-1st grade.',
    `Target word: "${target.lemma}" (${target.pos}), meaning in this sense: ${target.jaSummary}`,
    'Return:',
    '- nuanceNote: one or two Japanese sentences on the nuance of the target. onomatopoeia: ONLY genuine, natural Japanese mimetic/onomatopoeia words (katakana, e.g. ジロッと for glare, チラッと for glance). For abstract or general words (e.g. work, operate, decide) where no natural mimetic fits, return an empty array [] and never force awkward words. searchTags: Japanese hiragana/kanji search keys.',
    '- manner: up to 5 sibling words sharing the same core meaning but differing in manner/attitude (e.g. look -> glare, stare). modifierJa is the short difference in Japanese (e.g. "+ 怒り・敵意"), modifierEn its English gloss. aliases: other acceptable synonyms for the same slot.',
    '- phrasal: up to 3 common phrasal verbs built from the target plus a particle; particleCoreJa is the core image of the particle in Japanese; equivalent is a formal one-word verb (empty strings if none).',
    '- etymology: up to 2 Latin/Greek/Germanic word parts that appear in the target (or a related word); formula like "in- (中へ) + spect"; related: up to 4 other common words with the same part. Use an empty array if the word has no useful etymology.',
    'Do not include the target itself. Output lowercase lemmas.',
  ].join('\n');
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const s = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const sa = (v: unknown): string[] => (Array.isArray(v) ? v.map(s).filter((x) => x !== '') : []);
const POS_LIST: readonly Pos[] = ['verb', 'noun', 'adjective', 'adverb', 'preposition', 'other'];
const pos = (v: unknown): Pos => POS_LIST.find((p) => p === s(v)) ?? 'other';
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter(isRecord) : []);

export function parseDeepDive(value: unknown): DeepDiveResult {
  if (!isRecord(value)) throw new InvalidAiResponseError('not an object');
  const manner = list(value.manner)
    .filter((m) => s(m.lemma) !== '')
    .slice(0, 5)
    .map((m): MannerItem => ({
      lemma: s(m.lemma).toLowerCase(),
      pos: pos(m.pos),
      jaSummary: s(m.jaSummary),
      nuanceNote: s(m.nuanceNote),
      modifierJa: s(m.modifierJa),
      modifierEn: s(m.modifierEn),
      onomatopoeia: sa(m.onomatopoeia),
      aliases: sa(m.aliases).map((a) => a.toLowerCase()),
    }));
  const phrasal = list(value.phrasal)
    .filter((p) => s(p.lemma) !== '' && s(p.particle) !== '')
    .slice(0, 3)
    .map((p): PhrasalItem => ({
      lemma: s(p.lemma).toLowerCase(),
      particle: s(p.particle).toLowerCase(),
      particleCoreJa: s(p.particleCoreJa),
      jaSummary: s(p.jaSummary),
      equivalent:
        s(p.equivalentLemma) === ''
          ? null
          : { lemma: s(p.equivalentLemma).toLowerCase(), jaSummary: s(p.equivalentJa), relationJa: s(p.equivalentRelationJa) },
    }));
  const etymology = list(value.etymology)
    .filter((e) => s(e.part) !== '')
    .slice(0, 2)
    .map((e): EtymologyItem => ({
      part: s(e.part).toLowerCase(),
      role: s(e.role) === 'prefix' ? 'prefix' : s(e.role) === 'suffix' ? 'suffix' : 'root',
      meaningJa: s(e.meaningJa),
      formula: s(e.formula),
      related: list(e.related)
        .filter((r) => s(r.lemma) !== '')
        .slice(0, 4)
        .map((r) => ({ lemma: s(r.lemma).toLowerCase(), pos: pos(r.pos), jaSummary: s(r.jaSummary) })),
    }));
  return {
    nuanceNote: s(value.nuanceNote),
    onomatopoeia: sa(value.onomatopoeia),
    searchTags: sa(value.searchTags),
    manner,
    phrasal,
    etymology,
  };
}

export async function runDeepDive(args: { apiKey: string; model: string; target: WordNode; fetchImpl?: typeof fetch }): Promise<DeepDiveResult> {
  const json = await generateJson({
    apiKey: args.apiKey,
    model: args.model,
    prompt: buildDeepDivePrompt(args.target),
    schema: DEEP_DIVE_SCHEMA,
    fetchImpl: args.fetchImpl,
  });
  return parseDeepDive(json);
}
