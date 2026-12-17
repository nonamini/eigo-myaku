import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../stores/appStore';
import type { Direction } from '../../ai/schemas';
import { annotateEnglish, radarJapanese, type LemmaFn } from '../../nlp/assist';
import { loadLemmatizer } from '../../nlp/lemmatize';

interface Props {
  direction: Direction;
  text: string;
}

/** Local (zero-API) learning assist shown under the original text. */
export default function AssistPanel({ direction, text }: Props) {
  const { t } = useTranslation();
  const nodes = useAppStore((s) => s.nodes);
  const focus = useAppStore((s) => s.focus);
  const [lemmatize, setLemmatize] = useState<LemmaFn | null>(null);

  useEffect(() => {
    if (direction !== 'en_to_ja' || lemmatize) return;
    let alive = true;
    void loadLemmatizer().then((fn) => {
      if (alive) setLemmatize(() => fn);
    });
    return () => {
      alive = false;
    };
  }, [direction, lemmatize]);

  const tokens = useMemo(
    () => (direction === 'en_to_ja' && lemmatize && text.trim() !== '' ? annotateEnglish(text, nodes, lemmatize) : []),
    [direction, lemmatize, text, nodes],
  );
  const hits = useMemo(() => (direction === 'ja_to_en' ? radarJapanese(text, nodes) : []), [direction, text, nodes]);

  if (text.trim() === '') return null;

  if (direction === 'ja_to_en') {
    if (hits.length === 0) return null;
    return (
      <div className="rounded bg-slate-50 p-3">
        <h3 className="text-xs font-semibold text-slate-500">{t('assist.radar')}</h3>
        <div className="mt-1 flex flex-wrap gap-2">
          {hits.map(({ node, matched }) => (
            <button
              key={node.id}
              type="button"
              onClick={() => focus(node.id)}
              title={t('assist.matched', { key: matched })}
              className="rounded border border-slate-300 bg-white px-2 py-1 text-sm hover:border-slate-500"
            >
              <span className="font-semibold text-slate-800">{node.lemma}</span>{' '}
              <span className="text-xs text-slate-500">{node.jaSummary}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (tokens.length === 0) return null;
  const hasPhrasal = tokens.some((tk) => tk.phrasal);
  return (
    <div className="rounded bg-slate-50 p-3">
      <h3 className="text-xs font-semibold text-slate-500">{t('assist.ruby')}</h3>
      <p className="mt-1 whitespace-pre-wrap text-base leading-8 text-slate-800">
        {tokens.map((tk, i) =>
          tk.isWord ? (
            <span key={i} className={tk.phrasal ? 'rounded bg-amber-100 px-0.5' : undefined} title={tk.phrasal ?? undefined}>
              {tk.ruby ? (
                <ruby>
                  {tk.text}
                  <rt className="text-[10px] text-sky-700">{tk.ruby}</rt>
                </ruby>
              ) : (
                tk.text
              )}
            </span>
          ) : (
            <span key={i}>{tk.text}</span>
          ),
        )}
      </p>
      {hasPhrasal && <p className="mt-1 text-xs text-amber-700">{t('assist.phrasal')}</p>}
    </div>
  );
}
