import type { ExtractedWord } from '../ai/schemas';
import type { GraphEdge, GraphNode, PhrasalVerbNode, Sentence, WordNode } from '../types';
import { buildPhrasalId, buildWordId, normalizeLemma } from './identity';
import { buildHintMask } from './solve';

export type MatchState = 'new' | 'known' | 'hidden';

const isWord = (n: GraphNode): n is WordNode => n.type === 'word';

export function findWord(w: ExtractedWord, nodes: GraphNode[]): WordNode[] {
  const lemma = normalizeLemma(w.lemma);
  return nodes.filter(
    (n): n is WordNode =>
      isWord(n) && n.pos === w.pos && (normalizeLemma(n.lemma) === lemma || n.acceptedAliases.some((a) => normalizeLemma(a) === lemma)),
  );
}

/**
 * How an extracted item relates to the existing DB:
 * - known: already unlocked (grayed out by default)
 * - hidden: exists as a locked `???` slot (answer appears, so it auto-unlocks)
 * - new: not in the DB
 */
export function classify(w: ExtractedWord, nodes: GraphNode[]): MatchState {
  if (w.kind === 'phrasal_verb') {
    const n = nodes.find((x) => x.id === buildPhrasalId(w.lemma, 1));
    return !n ? 'new' : n.type === 'phrasal_verb' && n.status === 'locked' ? 'hidden' : 'known';
  }
  const found = findWord(w, nodes);
  if (found.length === 0) return 'new';
  return found.some((n) => n.status === 'unlocked') ? 'known' : 'hidden';
}

/** Join two extracted words (e.g. `look` + `up`) into one phrasal verb entry. */
export function joinPhrasal(a: ExtractedWord, b: ExtractedWord): ExtractedWord {
  return {
    surface: `${a.surface} ${b.surface}`,
    lemma: `${a.lemma} ${b.lemma}`,
    kind: 'phrasal_verb',
    pos: 'verb',
    jaSummary: a.jaSummary,
    coreConceptId: a.coreConceptId ?? b.coreConceptId,
  };
}

export interface ImportResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  wordIds: string[];
}

const addSentence = <T extends { sentenceIds: string[] }>(n: T, sentenceId: string): T =>
  n.sentenceIds.includes(sentenceId) ? n : { ...n, sentenceIds: [...n.sentenceIds, sentenceId] };

/**
 * Pure commit logic. `selected` are the rows the user left checked.
 * - new            -> create an unlocked node
 * - hidden         -> unlock the existing locked node (auto-merge)
 * - known (checked) -> user says it is a new sense: create next senseIndex
 */
export function buildImport(selected: ExtractedWord[], nodes: GraphNode[], edges: GraphEdge[], sentence: Pick<Sentence, 'id'>): ImportResult {
  const out = new Map<string, GraphNode>();
  const outEdges = new Map<string, GraphEdge>();
  const wordIds: string[] = [];
  const have = new Map(nodes.map((n) => [n.id, n]));
  const haveEdge = new Set(edges.map((e) => e.id));
  const current = (id: string): GraphNode | undefined => out.get(id) ?? have.get(id);
  const touch = (n: GraphNode) => {
    out.set(n.id, n);
    if (!wordIds.includes(n.id)) wordIds.push(n.id);
  };
  const link = (edge: GraphEdge) => {
    if (!haveEdge.has(edge.id) && !outEdges.has(edge.id)) outEdges.set(edge.id, edge);
  };

  // Words first so phrasal verbs can find their base verb.
  const ordered = [...selected].sort((a, b) => Number(a.kind === 'phrasal_verb') - Number(b.kind === 'phrasal_verb'));

  for (const w of ordered) {
    if (w.kind === 'phrasal_verb') {
      const id = buildPhrasalId(w.lemma, 1);
      const existing = current(id);
      const parts = normalizeLemma(w.lemma).split(' ');
      const particle = parts.length > 1 ? (parts[parts.length - 1] ?? '') : '';
      const base = parts.slice(0, -1).join(' ');
      let node: PhrasalVerbNode;
      if (existing?.type === 'phrasal_verb') {
        node = { ...existing, status: 'unlocked' };
      } else {
        node = {
          id,
          type: 'phrasal_verb',
          lemma: normalizeLemma(w.lemma),
          baseVerbId: buildWordId(base, 'verb', 1),
          particle,
          particleCoreJa: '',
          jaSummary: w.jaSummary,
          status: 'unlocked',
          rank: 'normal',
          isDeepDived: false,
        };
      }
      touch(node);
      if (current(node.baseVerbId)) link({ id: `edge_${node.baseVerbId}_PHRASAL_OF_${id}`, source: node.baseVerbId, target: id, relation: 'PHRASAL_OF' });
      continue;
    }

    const found = findWord(w, [...have.values(), ...out.values()]);
    const hidden = found.find((n) => n.status === 'locked');
    const unlocked = found.filter((n) => n.status === 'unlocked');
    let node: WordNode;
    if (hidden && unlocked.length === 0) {
      node = addSentence({ ...hidden, status: 'unlocked' }, sentence.id);
    } else if (unlocked.length > 0) {
      const next = Math.max(...found.map((n) => n.senseIndex)) + 1;
      node = {
        id: buildWordId(w.lemma, w.pos, next),
        type: 'word',
        lemma: normalizeLemma(w.lemma),
        pos: w.pos,
        senseIndex: next,
        jaSummary: w.jaSummary,
        searchTags: [],
        onomatopoeia: [],
        nuanceNote: '',
        acceptedAliases: [],
        hintMask: buildHintMask(w.lemma),
        status: 'unlocked',
        rank: 'normal',
        isExSlot: false,
        isDeepDived: false,
        sentenceIds: [sentence.id],
      };
    } else {
      node = {
        id: buildWordId(w.lemma, w.pos, 1),
        type: 'word',
        lemma: normalizeLemma(w.lemma),
        pos: w.pos,
        senseIndex: 1,
        jaSummary: w.jaSummary,
        searchTags: [],
        onomatopoeia: [],
        nuanceNote: '',
        acceptedAliases: [],
        hintMask: buildHintMask(w.lemma),
        status: 'unlocked',
        rank: 'normal',
        isExSlot: false,
        isDeepDived: false,
        sentenceIds: [sentence.id],
      };
    }
    touch(node);
    if (w.coreConceptId && have.has(w.coreConceptId)) {
      link({ id: `edge_${node.id}_BELONGS_TO_CORE_${w.coreConceptId}`, source: node.id, target: w.coreConceptId, relation: 'BELONGS_TO_CORE' });
    }
  }

  return { nodes: [...out.values()], edges: [...outEdges.values()], wordIds };
}
