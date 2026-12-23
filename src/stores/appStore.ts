import { create } from 'zustand';
import { db } from '../storage/db';
import { Repository } from '../storage/repository';
import { computeStats, detectMerge, type FrontierStats } from '../domain/graph';
import { judgeAnswer, mergeRank, type SolveMode } from '../domain/solve';
import { STARTER_PACK } from '../data/starterPack';
import { CORE_CONCEPTS } from '../data/coreConcepts';
import { buildImport } from '../domain/importWords';
import type { ExtractedWord } from '../ai/schemas';
import { runDeepDive } from '../ai/deepDive';
import { buildDeepDive } from '../domain/deepDive';
import { parseBackup } from '../domain/backup';
import { mergeBackups } from '../domain/mergeBackup';
import { settingsStorage } from '../storage/settings';
import { findExistingGist, gistStorage, GistSyncError, pullGist, pushGist } from '../storage/gistSync';
import { runJudge, type JudgeResult } from '../ai/judge';
import { buildExSlot } from '../domain/exSlot';
import type { GraphEdge, GraphNode, PhrasalVerbNode, Sentence, WordNode } from '../types';

const repo = new Repository(db);

export type Tab = 'training' | 'board' | 'thesaurus' | 'history' | 'settings';
export type GuideTopic = 'training' | 'board' | 'focus' | 'thesaurus' | 'settings';
export type SolveOutcome = 'correct' | 'sibling' | 'miss';
type Slot = WordNode | PhrasalVerbNode;

interface AppState {
  nodes: GraphNode[];
  edges: GraphEdge[];
  stats: FrontierStats;
  loaded: boolean;
  sentences: Sentence[];
  tab: Tab;
  focusId: string | null;
  guideTopic: GuideTopic | null;
  mergeNotice: { before: number; after: number } | null;
  syncStatus: 'idle' | 'syncing' | 'ok' | 'error';
  syncErrorKind: string | null;
  load: () => Promise<void>;
  setTab: (tab: Tab) => void;
  focus: (id: string) => void;
  unfocus: () => void;
  openGuide: (topic: GuideTopic) => void;
  closeGuide: () => void;
  importStarter: () => Promise<void>;
  /** Unlock a locked slot. `input` is required for hint / nohint modes. */
  solve: (slotId: string, mode: SolveMode, input?: string) => Promise<SolveOutcome>;
  dismissMerge: () => void;
  /** Ask the AI whether a locally-missed answer is a valid alternative; if so add it as an EX slot. Throws GeminiError. */
  judgeAlternative: (slotId: string, input: string) => Promise<JudgeResult>;
  /** AI processing 2: expand the network around a word (first time only). Throws GeminiError. */
  deepDive: (id: string) => Promise<void>;
  exportBackup: () => Promise<string>;
  /** Merge a backup file's JSON text into the DB without overwriting existing progress. */
  importBackup: (text: string) => Promise<{ nodes: number; edges: number; sentences: number }>;
  /** Commit confirmed extraction rows: create / unlock nodes, link cores, update sentence. */
  commitImport: (sentence: Sentence, selected: ExtractedWord[]) => Promise<void>;
  /** Persist a processed sentence to the history table. */
  recordSentence: (sentence: Sentence) => Promise<void>;
  /** Update a word's personal memo in IndexedDB and state. */
  updateMemo: (wordId: string, memo: string) => Promise<void>;
  /** Mark a word or phrasal verb as reviewed right now (polishes a rusty bridge). */
  markReviewed: (id: string) => Promise<void>;
  /** Sync local DB with private GitHub Gist (non-destructive merge + push). */
  syncWithGist: () => Promise<void>;
}

const isSlot = (n: GraphNode | undefined): n is Slot => n?.type === 'word' || n?.type === 'phrasal_verb';

export const useAppStore = create<AppState>((set, get) => ({
  nodes: [],
  edges: [],
  stats: { unlockedCount: 0, islandCount: 0, largestContinent: 0 },
  loaded: false,
  sentences: [],
  tab: 'training',
  focusId: null,
  guideTopic: null,
  mergeNotice: null,
  syncStatus: 'idle',
  syncErrorKind: null,

  async load() {
    const wasLoaded = get().loaded;
    await repo.importMissing({ version: 1, exportedAt: 0, nodes: [...CORE_CONCEPTS], edges: [], sentences: [] });
    const [nodes, edges] = await Promise.all([repo.listNodes(), repo.listEdges()]);
    const sentences = await repo.listSentences();
    set({ nodes, edges, sentences, stats: computeStats(nodes, edges), loaded: true });
    if (!wasLoaded && gistStorage.getToken() !== '') {
      void get().syncWithGist();
    }
  },

  setTab: (tab) => set({ tab, guideTopic: null }),
  focus: (id) => set({ focusId: id, tab: 'board', guideTopic: null }),
  unfocus: () => set({ focusId: null }),
  openGuide: (topic) => set({ guideTopic: topic }),
  closeGuide: () => set({ guideTopic: null }),

  async importStarter() {
    await repo.importMissing(STARTER_PACK);
    await get().load();
  },

  async commitImport(sentence, selected) {
    const { nodes, edges, stats: before } = get();
    const res = buildImport(selected, nodes, edges, sentence);
    await repo.putNodes(res.nodes);
    await repo.putEdges(res.edges);
    const updatedSentence: Sentence = { ...sentence, wordIds: res.wordIds };
    await repo.putSentence(updatedSentence);
    set({ sentences: [updatedSentence, ...get().sentences.filter((x) => x.id !== sentence.id)] });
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

  async deepDive(id) {
    const { nodes, edges, stats: before } = get();
    const target = nodes.find((n) => n.id === id);
    if (target?.type !== 'word' || target.isDeepDived) return;
    const res = await runDeepDive({ apiKey: settingsStorage.getApiKey(), model: settingsStorage.getModel(), target });
    const out = buildDeepDive(target, res, nodes, edges);
    await repo.putNodes(out.nodes);
    await repo.putEdges(out.edges);
    const nextNodes = [...nodes.filter((n) => !out.nodes.some((x) => x.id === n.id)), ...out.nodes];
    const nextEdges = [...edges, ...out.edges];
    const after = computeStats(nextNodes, nextEdges);
    const merge = detectMerge(before, after);
    set({
      nodes: nextNodes,
      edges: nextEdges,
      stats: after,
      mergeNotice: merge.merged ? { before: merge.islandsBefore, after: merge.islandsAfter } : null,
    });
  },

  async exportBackup() {
    return JSON.stringify(await repo.exportAll(), null, 2);
  },

  async importBackup(text) {
    const data = parseBackup(JSON.parse(text) as unknown);
    const res = await repo.importMissing(data);
    await get().load();
    return res;
  },

  async judgeAlternative(slotId, input) {
    const { nodes, edges, stats: before } = get();
    const target = nodes.find((n) => n.id === slotId);
    if (target?.type !== 'word' || target.status !== 'locked') throw new Error('not a locked word slot');
    const parentEdge = edges.find((e) => e.target === slotId && e.relation === 'MODIFIED_BY');
    const parent = parentEdge ? nodes.find((n) => n.id === parentEdge.source) : undefined;
    const verdict = await runJudge({
      apiKey: settingsStorage.getApiKey(),
      model: settingsStorage.getModel(),
      context: {
        parentLemma: parent?.type === 'word' ? parent.lemma : null,
        modifierJa: parentEdge?.modifier?.ja ?? '',
        target,
        input,
      },
    });
    if (!verdict.valid) return verdict;
    const out = buildExSlot(target, verdict, nodes, edges);
    await repo.putNodes(out.nodes);
    await repo.putEdges(out.edges);
    const nextNodes = [...nodes.filter((n) => !out.nodes.some((x) => x.id === n.id)), ...out.nodes];
    const nextEdges = [...edges, ...out.edges];
    const after = computeStats(nextNodes, nextEdges);
    const merge = detectMerge(before, after);
    set({
      nodes: nextNodes,
      edges: nextEdges,
      stats: after,
      mergeNotice: merge.merged ? { before: merge.islandsBefore, after: merge.islandsAfter } : null,
    });
    return verdict;
  },

  async markReviewed(id) {
    const { nodes } = get();
    const target = nodes.find((n) => n.id === id);
    if (!isSlot(target)) return;
    const updated: Slot = { ...target, lastReviewedAt: Date.now() };
    await repo.putNodes([updated]);
    set({ nodes: nodes.map((n) => (n.id === id ? updated : n)) });
  },

  async syncWithGist() {
    const token = gistStorage.getToken();
    if (token === '' || get().syncStatus === 'syncing') return;
    set({ syncStatus: 'syncing', syncErrorKind: null });
    try {
      const local = await repo.exportAll();
      let gistId = gistStorage.getGistId() || (await findExistingGist(token));
      let merged = local;
      if (gistId) {
        const remote = await pullGist(token, gistId);
        merged = mergeBackups(local, remote);
        await repo.putAll(merged);
      }
      gistId = await pushGist(token, gistId, merged);
      gistStorage.setGistId(gistId);
      const [nodes, edges, sentences] = await Promise.all([repo.listNodes(), repo.listEdges(), repo.listSentences()]);
      set({ nodes, edges, sentences, stats: computeStats(nodes, edges), syncStatus: 'ok', syncErrorKind: null });
    } catch (err) {
      const kind = err instanceof GistSyncError ? err.kind : 'network';
      set({ syncStatus: 'error', syncErrorKind: kind });
    }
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
    const updated: Slot = { ...node, status: 'unlocked', rank: mergeRank(node.rank, mode), lastReviewedAt: Date.now() };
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
    set({ sentences: [sentence, ...get().sentences.filter((x) => x.id !== sentence.id)] });
  },

  async updateMemo(wordId, memo) {
    const { nodes } = get();
    const target = nodes.find((n) => n.id === wordId);
    if (target?.type !== 'word') return;
    const trimmed = memo.trim();
    const updated: WordNode = { ...target, memo: trimmed === '' ? undefined : trimmed };
    await repo.putNodes([updated]);
    set({ nodes: nodes.map((n) => (n.id === wordId ? updated : n)) });
  },
}));
