import type { EigoMyakuDB } from './db';
import type { BackupData, GraphEdge, GraphNode, Sentence } from '../types';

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
  async importMissing(data: BackupData): Promise<{ nodes: number; edges: number }> {
    const haveNodes = new Set(await this.db.nodes.toCollection().primaryKeys());
    const haveEdges = new Set(await this.db.edges.toCollection().primaryKeys());
    const nodes = data.nodes.filter((n) => !haveNodes.has(n.id));
    const edges = data.edges.filter((e) => !haveEdges.has(e.id));
    await this.db.nodes.bulkPut(nodes);
    await this.db.edges.bulkPut(edges);
    return { nodes: nodes.length, edges: edges.length };
  }

  putSentence(sentence: Sentence): Promise<string> {
    return this.db.sentences.put(sentence);
  }

  listSentences(): Promise<Sentence[]> {
    return this.db.sentences.orderBy('createdAt').reverse().toArray();
  }
}
