import type { BackupData, GraphEdge, GraphNode, Sentence } from '../types';
import type { DailyQuote } from '../data/dailyQuotes';

export class InvalidBackupError extends Error {}

const NODE_TYPES = new Set(['word', 'phrasal_verb', 'concept', 'morpheme']);
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Structural validation of an imported backup file. Throws InvalidBackupError. */
export function parseBackup(value: unknown): BackupData {
  if (!isRecord(value)) throw new InvalidBackupError('not an object');
  if (typeof value.version !== 'number') throw new InvalidBackupError('missing version');
  if (value.version > 1) throw new InvalidBackupError('unsupported version');
  const { nodes, edges, sentences } = value;
  if (!Array.isArray(nodes) || !Array.isArray(edges) || !Array.isArray(sentences)) {
    throw new InvalidBackupError('missing collections');
  }
  for (const n of nodes) {
    if (!isRecord(n) || typeof n.id !== 'string' || typeof n.type !== 'string' || !NODE_TYPES.has(n.type)) {
      throw new InvalidBackupError('bad node');
    }
  }
  for (const e of edges) {
    if (!isRecord(e) || typeof e.id !== 'string' || typeof e.source !== 'string' || typeof e.target !== 'string' || typeof e.relation !== 'string') {
      throw new InvalidBackupError('bad edge');
    }
  }
  for (const s of sentences) {
    if (!isRecord(s) || typeof s.id !== 'string' || typeof s.original !== 'string') throw new InvalidBackupError('bad sentence');
  }
  const customQuotes = Array.isArray(value.customQuotes)
    ? (value.customQuotes.filter(
        (q): q is DailyQuote => isRecord(q) && typeof q.id === 'string' && typeof q.text === 'string' && q.text.trim() !== '',
      ) as DailyQuote[])
    : undefined;
  return {
    version: 1,
    exportedAt: typeof value.exportedAt === 'number' ? value.exportedAt : 0,
    nodes: nodes as GraphNode[],
    edges: edges as GraphEdge[],
    sentences: sentences as Sentence[],
    ...(customQuotes && customQuotes.length > 0 ? { customQuotes } : {}),
  };
}
