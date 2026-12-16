import type { BackupData, GraphEdge, GraphNode, MorphemeNode, PhrasalVerbNode, Relation, WordNode } from '../types';
import { buildHintMask } from '../domain/solve';
import { buildPhrasalId, buildWordId } from '../domain/identity';
import { CORE_CONCEPTS } from './coreConcepts';

interface WordInit {
  lemma: string;
  ja: string;
  note: string;
  unlocked: boolean;
  tags?: string[];
  onomatopoeia?: string[];
  aliases?: string[];
}

const word = (i: WordInit): WordNode => ({
  id: buildWordId(i.lemma, 'verb', 1),
  type: 'word',
  lemma: i.lemma,
  pos: 'verb',
  senseIndex: 1,
  jaSummary: i.ja,
  searchTags: i.tags ?? [],
  onomatopoeia: i.onomatopoeia ?? [],
  nuanceNote: i.note,
  acceptedAliases: i.aliases ?? [],
  hintMask: buildHintMask(i.lemma),
  status: i.unlocked ? 'unlocked' : 'locked',
  rank: 'normal',
  isExSlot: false,
  isDeepDived: i.unlocked,
  sentenceIds: [],
});

const phrasal = (lemma: string, base: string, particle: string, coreJa: string, ja: string): PhrasalVerbNode => ({
  id: buildPhrasalId(lemma, 1),
  type: 'phrasal_verb',
  lemma,
  baseVerbId: buildWordId(base, 'verb', 1),
  particle,
  particleCoreJa: coreJa,
  jaSummary: ja,
  status: 'unlocked',
  rank: 'normal',
  isDeepDived: false,
});

const morpheme = (key: string, part: string, role: MorphemeNode['role'], meaningJa: string): MorphemeNode => ({
  id: `morph_${key}`,
  type: 'morpheme',
  part,
  role,
  meaningJa,
});

const edge = (source: string, target: string, relation: Relation, modifier?: GraphEdge['modifier']): GraphEdge => ({
  id: `edge_${source}_${relation}_${target}`,
  source,
  target,
  relation,
  ...(modifier ? { modifier } : {}),
});

const id = (lemma: string): string => buildWordId(lemma, 'verb', 1);

const look = word({ lemma: 'look', ja: '見る', note: '視線を向ける基本の動詞。', unlocked: true });
const glance = word({ lemma: 'glance', ja: 'ちらっと見る', note: '短く一瞥する。', unlocked: true, onomatopoeia: ['チラッと'] });
const glare = word({ lemma: 'glare', ja: '睨みつける', note: '強い怒りや敵意を込めて鋭く見る。', unlocked: false, tags: ['にらむ', '怒り'], onomatopoeia: ['ジロッと', 'ギラッと'], aliases: ['glower'] });
const stare = word({ lemma: 'stare', ja: 'じっと見つめる', note: '目を離さず凝視する。', unlocked: false, tags: ['凝視'], onomatopoeia: ['ジーッと'] });
const peek = word({ lemma: 'peek', ja: 'こっそり覗く', note: '隙間などからそっと見る。', unlocked: false, onomatopoeia: ['コソッと'] });
const spectate = word({ lemma: 'spectate', ja: '観戦する', note: '試合や催しを観る。', unlocked: false });

const put = word({ lemma: 'put', ja: '置く', note: '物を特定の場所に置く基本動詞。', unlocked: true });
const putOff = phrasal('put off', 'put', 'off', '分離・先送り', '延期する');
const postpone = word({ lemma: 'postpone', ja: '延期する', note: 'put off のフォーマルな言い方。', unlocked: false });

const inspect = word({ lemma: 'inspect', ja: '検査する', note: '細部まで調べる。', unlocked: true });
const respect = word({ lemma: 'respect', ja: '尊敬する', note: '振り返って見る、が原義。', unlocked: false });
const spect = morpheme('spect', 'spect / spic', 'root', '見る・観察する');

export const STARTER_PACK: BackupData = {
  version: 1,
  exportedAt: 0,
  nodes: [
    ...CORE_CONCEPTS,
    look, glance, glare, stare, peek, spectate,
    put, putOff, postpone,
    inspect, respect, spect,
  ] satisfies GraphNode[],
  edges: [
    edge(look.id, 'concept_visual_perception', 'BELONGS_TO_CORE'),
    edge(put.id, 'concept_movement', 'BELONGS_TO_CORE'),
    edge(look.id, glance.id, 'MODIFIED_BY', { ja: '+ 一瞬だけ', en: '+ briefly' }),
    edge(look.id, glare.id, 'MODIFIED_BY', { ja: '+ 怒り・敵意', en: '+ angrily' }),
    edge(look.id, stare.id, 'MODIFIED_BY', { ja: '+ じっと凝視', en: '+ fixedly' }),
    edge(look.id, peek.id, 'MODIFIED_BY', { ja: '+ こっそり', en: '+ secretly' }),
    edge(look.id, spectate.id, 'MODIFIED_BY', { ja: '+ 催しを見物', en: '+ as an event' }),
    edge(put.id, putOff.id, 'PHRASAL_OF'),
    edge(putOff.id, postpone.id, 'EQUIVALENT_TO', { ja: '口語 ⇔ フォーマル' }),
    edge(inspect.id, spect.id, 'DERIVED_FROM', { formula: 'in- (中へ) + spect' }),
    edge(respect.id, spect.id, 'DERIVED_FROM', { formula: 're- (再び) + spect' }),
    edge(spectate.id, spect.id, 'DERIVED_FROM', { formula: 'spect + -ate' }),
  ],
  sentences: [],
};

export { id as starterWordId };
