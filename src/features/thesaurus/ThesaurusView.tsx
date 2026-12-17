import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../stores/appStore';
import { searchThesaurus } from '../../domain/thesaurus';

export default function ThesaurusView() {
  const { t } = useTranslation();
  const nodes = useAppStore((s) => s.nodes);
  const edges = useAppStore((s) => s.edges);
  const focus = useAppStore((s) => s.focus);
  const [query, setQuery] = useState('');

  const hits = useMemo(() => searchThesaurus(query, nodes, edges), [query, nodes, edges]);

  return (
    <section className="mx-auto max-w-3xl space-y-3 p-4">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('thesaurus.placeholder')}
        aria-label={t('thesaurus.placeholder')}
        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm"
      />
      <p className="text-xs text-slate-500">{t('thesaurus.help')}</p>
      {hits.length === 0 ? (
        <p className="text-sm text-slate-500">{t('thesaurus.empty')}</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {hits.map(({ node, fields }) => (
            <li key={node.id}>
              <button type="button" onClick={() => focus(node.id)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-slate-50">
                <span>
                  <span className="font-semibold text-slate-800">{node.lemma}</span>{' '}
                  <span className="text-sm text-slate-500">{node.jaSummary}</span>
                </span>
                <span className="flex flex-wrap justify-end gap-1">
                  {fields.map((f) => (
                    <span key={f} className="rounded bg-slate-100 px-1 text-xs text-slate-500">
                      {t(`thesaurus.field.${f}`)}
                    </span>
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
