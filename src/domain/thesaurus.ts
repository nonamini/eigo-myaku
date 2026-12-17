import type { GraphEdge, GraphNode, PhrasalVerbNode, WordNode } from '../types';
import { toHiragana } from '../nlp/assist';

export type ThesaurusField = 'lemma' | 'ja' | 'tag' | 'onomatopoeia' | 'nuance' | 'baseVerb' | 'particle';

export interface ThesaurusHit {
  node: WordNode | PhrasalVerbNode;
  fields: ThesaurusField[];
  score: number;
}

const WEIGHT: Record<ThesaurusField, number> = {
  lemma: 5,
  ja: 4,
  tag: 4,
  onomatopoeia: 3,
  baseVerb: 3,
  particle: 3,
  nuance: 1,
};

const norm = (s: string): string => toHiragana(s.toLowerCase());

/** Fields of a card that can be searched, with the base verb / particle resolved from the graph. */
function fieldsOf(n: WordNode | PhrasalVerbNode, nodes: GraphNode[], edges: GraphEdge[]): [ThesaurusField, string][] {
  const out: [ThesaurusField, string][] = [
    ['lemma', n.lemma],
    ['ja', n.jaSummary],
  ];
  if (n.type === 'word') {
    n.searchTags.forEach((t) => out.push(['tag', t]));
    n.onomatopoeia.forEach((o) => out.push(['onomatopoeia', o]));
    out.push(['nuance', n.nuanceNote]);
    for (const e of edges) {
      if (e.target !== n.id || e.relation !== 'MODIFIED_BY') continue;
      const parent = nodes.find((x) => x.id === e.source);
      if (parent?.type === 'word') out.push(['baseVerb', parent.lemma]);
    }
  } else {
    out.push(['particle', n.particle], ['particle', n.particleCoreJa]);
    const base = nodes.find((x) => x.id === n.baseVerbId);
    if (base?.type === 'word') out.push(['baseVerb', base.lemma]);
  }
  return out.filter(([, v]) => v.trim() !== '');
}

/**
 * Local reverse lookup over unlocked cards only.
 * Matches Japanese nuance, mimetic words, tags, base verb and particle (kana-insensitive substring).
 * An empty query lists every unlocked card alphabetically.
 */
export function searchThesaurus(query: string, nodes: GraphNode[], edges: GraphEdge[]): ThesaurusHit[] {
  const q = norm(query.trim());
  const cards = nodes.filter(
    (n): n is WordNode | PhrasalVerbNode => (n.type === 'word' || n.type === 'phrasal_verb') && n.status === 'unlocked',
  );
  if (q === '') {
    return cards.map((node) => ({ node, fields: [], score: 0 })).sort((a, b) => a.node.lemma.localeCompare(b.node.lemma));
  }
  const hits: ThesaurusHit[] = [];
  for (const node of cards) {
    const fields = new Set<ThesaurusField>();
    for (const [f, v] of fieldsOf(node, nodes, edges)) if (norm(v).includes(q)) fields.add(f);
    if (fields.size > 0) {
      hits.push({ node, fields: [...fields], score: [...fields].reduce((s, f) => s + WEIGHT[f], 0) });
    }
  }
  return hits.sort((a, b) => b.score - a.score || a.node.lemma.localeCompare(b.node.lemma));
}
