import type { LemmaFn } from './assist';

/** Lazily load compromise (kept out of the initial bundle) and return a lemma candidate function. */
export async function loadLemmatizer(): Promise<LemmaFn> {
  const { default: nlp } = await import('compromise');
  const cache = new Map<string, string[]>();
  return (token) => {
    const hit = cache.get(token);
    if (hit) return hit;
    const out = new Set<string>([token]);
    const asVerb = nlp(token);
    asVerb.verbs().toInfinitive();
    out.add(asVerb.text('normal'));
    const asNoun = nlp(token);
    asNoun.nouns().toSingular();
    out.add(asNoun.text('normal'));
    const result = [...out].filter((s) => s !== '');
    cache.set(token, result);
    return result;
  };
}
