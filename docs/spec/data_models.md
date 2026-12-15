# データモデル: 英語脈

IndexedDB (Dexie)。ID規則: 単語 `word_{lemma}_{pos}_{senseIndex}`。

## Node (判別共用体 `type`)
```ts
type NodeStatus = 'unlocked' | 'locked';
type Rank = 'normal' | 'silver' | 'gold';
type Pos = 'verb' | 'noun' | 'adjective' | 'adverb' | 'preposition' | 'other';

interface WordNode {
  id: string; type: 'word';
  lemma: string; pos: Pos; senseIndex: number;
  jaSummary: string;
  searchTags: string[]; onomatopoeia: string[];
  nuanceNote: string;
  acceptedAliases: string[];
  hintMask: string;
  status: NodeStatus; rank: Rank;
  isExSlot: boolean; isDeepDived: boolean;
  sentenceIds: string[];
  memo?: string;
}
interface PhrasalVerbNode {
  id: string; type: 'phrasal_verb';
  lemma: string; baseVerbId: string;
  particle: string; particleCoreJa: string;
  jaSummary: string;
  status: NodeStatus; rank: Rank; isDeepDived: boolean;
}
interface ConceptNode { id: string; type: 'concept'; labelJa: string; isFixedCore: true; }
interface MorphemeNode {
  id: string; type: 'morpheme';
  part: string; role: 'prefix' | 'root' | 'suffix'; meaningJa: string;
}
type GraphNode = WordNode | PhrasalVerbNode | ConceptNode | MorphemeNode;
```

## Edge
```ts
type Relation = 'MODIFIED_BY' | 'EQUIVALENT_TO' | 'DERIVED_FROM' | 'BELONGS_TO_CORE' | 'PHRASAL_OF';
interface GraphEdge {
  id: string; source: string; target: string;
  relation: Relation;
  modifier?: { ja?: string; en?: string; formula?: string };
}
```

## Sentence（履歴、盤面ノードとは別テーブル）
```ts
interface Sentence {
  id: string; direction: 'en_to_ja' | 'ja_to_en';
  original: string; userTranslation?: string; aiTranslation: string;
  meaningVerdict?: 'pass' | 'close' | 'wrong';
  upgradeSuggestion?: string;
  wordIds: string[]; createdAt: number;
}
```

## Settings / Meta
```ts
interface AppSettings { geminiApiKey?: string; locale: 'ja' | 'en'; }
```
APIキーはLocalStorageに保存しバックアップJSONへ含めない。

## バックアップJSON
`{ version: number, exportedAt: number, nodes: GraphNode[], edges: GraphEdge[], sentences: Sentence[] }`

## 固定概念コア
`src/data/coreConcepts.ts`（50〜100件, 例 `concept_visual_perception`）。AIは必ずこのIDから親を選択。

## Dexie ストア
`nodes: id, type, lemma, status` / `edges: id, source, target, relation` / `sentences: id, createdAt`
