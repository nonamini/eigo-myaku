import type { EigoMyakuDB } from './db';
import type { GraphEdge, GraphNode, Sentence } from '../types';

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

  putSentence(sentence: Sentence): Promise<string> {
    return this.db.sentences.put(sentence);
  }

  listSentences(): Promise<Sentence[]> {
    return this.db.sentences.orderBy('createdAt').reverse().toArray();
  }
}
