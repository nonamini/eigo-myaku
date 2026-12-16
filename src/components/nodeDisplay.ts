import type { GraphNode } from '../types';

export function nodeLabel(n: GraphNode): string {
  switch (n.type) {
    case 'word':
    case 'phrasal_verb':
      return n.lemma;
    case 'concept':
      return n.labelJa;
    case 'morpheme':
      return n.part;
  }
}

export function nodeSummary(n: GraphNode): string {
  switch (n.type) {
    case 'word':
    case 'phrasal_verb':
      return n.jaSummary;
    case 'concept':
      return '';
    case 'morpheme':
      return n.meaningJa;
  }
}
