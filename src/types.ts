import type { DailyQuote } from './data/dailyQuotes';

export type NodeStatus = 'unlocked' | 'locked';
export type Rank = 'normal' | 'silver' | 'gold';
export type Pos = 'verb' | 'noun' | 'adjective' | 'adverb' | 'preposition' | 'other';

export interface WordNode {
  id: string;
  type: 'word';
  lemma: string;
  pos: Pos;
  senseIndex: number;
  jaSummary: string;
  searchTags: string[];
  onomatopoeia: string[];
  nuanceNote: string;
  acceptedAliases: string[];
  hintMask: string;
  status: NodeStatus;
  rank: Rank;
  isExSlot: boolean;
  isDeepDived: boolean;
  sentenceIds: string[];
  memo?: string;
  lastReviewedAt?: number;
}

export interface PhrasalVerbNode {
  id: string;
  type: 'phrasal_verb';
  lemma: string;
  baseVerbId: string;
  particle: string;
  particleCoreJa: string;
  jaSummary: string;
  status: NodeStatus;
  rank: Rank;
  isDeepDived: boolean;
  lastReviewedAt?: number;
}

export interface ConceptNode {
  id: string;
  type: 'concept';
  labelJa: string;
  isFixedCore: true;
}

export interface MorphemeNode {
  id: string;
  type: 'morpheme';
  part: string;
  role: 'prefix' | 'root' | 'suffix';
  meaningJa: string;
}

export type GraphNode = WordNode | PhrasalVerbNode | ConceptNode | MorphemeNode;

export type Relation =
  | 'MODIFIED_BY'
  | 'EQUIVALENT_TO'
  | 'DERIVED_FROM'
  | 'BELONGS_TO_CORE'
  | 'PHRASAL_OF';

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relation: Relation;
  modifier?: { ja?: string; en?: string; formula?: string };
}

export interface Sentence {
  id: string;
  direction: 'en_to_ja' | 'ja_to_en';
  original: string;
  userTranslation?: string;
  aiTranslation: string;
  meaningVerdict?: 'pass' | 'close' | 'wrong';
  upgradeSuggestion?: string;
  wordIds: string[];
  createdAt: number;
}

export interface AppSettings {
  geminiApiKey?: string;
  locale: 'ja' | 'en';
}

export interface BackupData {
  version: number;
  exportedAt: number;
  nodes: GraphNode[];
  edges: GraphEdge[];
  sentences: Sentence[];
  customQuotes?: DailyQuote[];
}
