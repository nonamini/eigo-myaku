import { create } from 'zustand';
import { db } from '../storage/db';
import { Repository } from '../storage/repository';
import { computeStats, detectMerge, type FrontierStats } from '../domain/graph';
import { judgeAnswer, mergeRank, type SolveMode } from '../domain/solve';
import { STARTER_PACK } from '../data/starterPack';
import { CORE_CONCEPTS } from '../data/coreConcepts';
import { buildImport } from '../domain/importWords';
import type { ExtractedWord } from '../ai/schemas';
import type { GraphEdge, GraphNode, PhrasalVerbNode, Sentence, WordNode } from '../types';

const repo = new Repository(db);

export type Tab = 'training' | 'board' | 'thesaurus' | 'history' | 'settings';
export type SolveOutcome = 'correct' | 'sibling' | 'miss';
type Slot = WordNode | PhrasalVerbNode;

interface AppState {
  nodes: GraphNode[];
  edges: GraphEdge[];
  stats: FrontierStats;
  loaded: boolean;
  tab: Tab;
  focusId: string | null;
  mergeNotice: { before: number; after: number } | null;
  load: () => Promise<void>;
  setTab: (tab: Tab) => void;
  focus: (id: string) => void;
  unfocus: () => void;
  importStarter: () => Promise<void>;
  /** Unlock a locked slot. `input` is required for hint / nohint modes. */
  solve: (slotId: string, mode: SolveMode, input?: string) => Promise<SolveOutcome>;
  dismissMerge: () => void;
  /** Commit confirmed extraction rows: create / unlock nodes, link cores, update sentence. */
  commitImport: (sentence: Sentence, selected: ExtractedWord[]) => Promise<void>;
  /** Persist a processed sentence to the history table. */
  recordSentence: (sentence: Sentence) => Promise<void>;
}

const isSlot = (n: GraphNode | undefined): n is Slot => n?.type === 'word' || n?.type === 'phrasal_verb';

export const useAppStore = create<AppState>((set, get) => ({
  nodes: [],
  edges: [],
  stats: { unlockedCount: 0, islandCount: 0, largestContinent: 0 },
  loaded: false,
  tab: 'training',
  focusId: null,
  mergeNotice: null,

  async load() {
    await repo.importMissing({ version: 1, exportedAt: 0, nodes: [...CORE_CONCEPTS], edges: [], sentences: [] });
    const [nodes, edges] = await Promise.all([repo.listNodes(), repo.listEdges()]);
    set({ nodes, edges, stats: computeStats(nodes, edges), loaded: true });
  },

  setTab: (tab) => set({ tab }),
  focus: (id) => set({ focusId: id, tab: 'board' }),
  unfocus: () => set({ focusId: null }),

  async importStarter() {
    await repo.importMissing(STARTER_PACK);
    await get().load();
  },

  async commitImport(sentence, selected) {
    const { nodes, edges, stats: before } = get();
    const res = buildImport(selected, nodes, edges, sentence);
    await repo.putNodes(res.nodes);
    await repo.putEdges(res.edges);
    await repo.putSentence({ ...sentence, wordIds: res.wordIds });
    const nextNodes = [...nodes.filter((n) => !res.nodes.some((x) => x.id === n.id)), ...res.nodes];
    const nextEdges = [...edges, ...res.edges];
    const after = computeStats(nextNodes, nextEdges);
    const merge = detectMerge(before, after);
    set({
      nodes: nextNodes,
      edges: nextEdges,
      stats: after,
      mergeNotice: merge.merged ? { before: merge.islandsBefore, after: merge.islandsAfter } : null,
    });
  },

  async solve(slotId, mode, input) {
    const { nodes, edges, stats: before } = get();
    const target = nodes.find((n) => n.id === slotId);
    if (!isSlot(target) || target.status !== 'locked') return 'miss';

    let unlockId = slotId;
    let outcome: SolveOutcome = 'correct';
    if (mode !== 'auto' && target.type === 'word') {
      const siblings = nodes.filter((n): n is WordNode => n.type === 'word' && n.status === 'locked');
      const verdict = judgeAnswer(input ?? '', target, siblings);
      if (verdict.kind === 'miss') return 'miss';
      if (verdict.kind === 'sibling') {
        unlockId = verdict.nodeId;
        outcome = 'sibling';
      }
    }

    const node = nodes.find((n) => n.id === unlockId);
    if (!isSlot(node)) return 'miss';
    const updated: Slot = { ...node, status: 'unlocked', rank: mergeRank(node.rank, mode) };
    await repo.putNodes([updated]);
    const nextNodes = nodes.map((n) => (n.id === updated.id ? updated : n));
    const after = computeStats(nextNodes, edges);
    const merge = detectMerge(before, after);
    set({
      nodes: nextNodes,
      stats: after,
      mergeNotice: merge.merged ? { before: merge.islandsBefore, after: merge.islandsAfter } : null,
    });
    return outcome;
  },

  dismissMerge: () => set({ mergeNotice: null }),

  async recordSentence(sentence) {
    await repo.putSentence(sentence);
  },
}));
