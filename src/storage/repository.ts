import type { EigoMyakuDB } from './db';
import type { BackupData, GraphEdge, GraphNode, Sentence } from '../types';
import { addCustomQuotes, loadCustomQuotes } from './customQuotes';

export class Repository {
  constructor(private readonly db: EigoMyakuDB) {}

  putNodes(nodes: GraphNode[]): Promise<string> {
    return this.db.nodes.bulkPut(nodes);
  }

  getNode(id: string): Promise<GraphNode | undefined> {
    return this.db.nodes.get(id);
  }

  listNodes(): Promise<GraphNode[]> {
    return this.db.nodes.toArray();
  }

  putEdges(edges: GraphEdge[]): Promise<string> {
    return this.db.edges.bulkPut(edges);
  }

  listEdges(): Promise<GraphEdge[]> {
    return this.db.edges.toArray();
  }

  /** Import data without overwriting anything that already exists (keeps user progress). */
  async importMissing(data: BackupData): Promise<{ nodes: number; edges: number; sentences: number }> {
    const haveNodes = new Set(await this.db.nodes.toCollection().primaryKeys());
    const haveEdges = new Set(await this.db.edges.toCollection().primaryKeys());
    const nodes = data.nodes.filter((n) => !haveNodes.has(n.id));
    const edges = data.edges.filter((e) => !haveEdges.has(e.id));
    await this.db.nodes.bulkPut(nodes);
    await this.db.edges.bulkPut(edges);
    const haveSentences = new Set(await this.db.sentences.toCollection().primaryKeys());
    const sentences = data.sentences.filter((s) => !haveSentences.has(s.id));
    await this.db.sentences.bulkPut(sentences);
    if (data.customQuotes && data.customQuotes.length > 0) addCustomQuotes(data.customQuotes);
    return { nodes: nodes.length, edges: edges.length, sentences: sentences.length };
  }

  async exportAll(): Promise<BackupData> {
    const [nodes, edges, sentences] = await Promise.all([this.listNodes(), this.listEdges(), this.db.sentences.toArray()]);
    const customQuotes = loadCustomQuotes();
    return { version: 1, exportedAt: Date.now(), nodes, edges, sentences, ...(customQuotes.length > 0 ? { customQuotes } : {}) };
  }

  async putAll(data: BackupData): Promise<void> {
    await Promise.all([
      this.db.nodes.bulkPut(data.nodes),
      this.db.edges.bulkPut(data.edges),
      this.db.sentences.bulkPut(data.sentences),
    ]);
    if (data.customQuotes && data.customQuotes.length > 0) addCustomQuotes(data.customQuotes);
  }

  putSentence(sentence: Sentence): Promise<string> {
    return this.db.sentences.put(sentence);
  }

  listSentences(): Promise<Sentence[]> {
    return this.db.sentences.orderBy('createdAt').reverse().toArray();
  }
}
