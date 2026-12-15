import Dexie, { type Table } from 'dexie';
import type { GraphEdge, GraphNode, Sentence } from '../types';

export class EigoMyakuDB extends Dexie {
  nodes!: Table<GraphNode, string>;
  edges!: Table<GraphEdge, string>;
  sentences!: Table<Sentence, string>;

  constructor(name = 'eigo-myaku') {
    super(name);
    this.version(1).stores({
      nodes: 'id, type, lemma, status',
      edges: 'id, source, target, relation',
      sentences: 'id, createdAt',
    });
  }
}

export const db = new EigoMyakuDB();
