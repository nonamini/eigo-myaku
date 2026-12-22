import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../stores/appStore';
import { searchThesaurus } from '../domain/thesaurus';

interface Props {
  onClose: () => void;
}

export default function QuickSearchModal({ onClose }: Props) {
  const { t } = useTranslation();
  const nodes = useAppStore((s) => s.nodes);
  const edges = useAppStore((s) => s.edges);
  const focus = useAppStore((s) => s.focus);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const hits = useMemo(() => searchThesaurus(query, nodes, edges).slice(0, 10), [query, nodes, edges]);

  const openNode = (id: string) => {
    focus(id);
    onClose();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const first = hits[0];
    if (first) openNode(first.node.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#1b2a41]/50 p-4 pt-16 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('quickSearch.open')}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#ddd5c7] bg-[#fffdf8] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={submit} className="flex items-center gap-2 border-b border-[#e5dfd3] px-3 py-2.5">
          <Search size={16} className="text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('quickSearch.placeholder')}
            className="min-w-0 flex-1 bg-transparent text-sm text-[#1b2a41] focus:outline-none"
          />
          <button type="button" onClick={onClose} aria-label={t('merge.close')} className="text-slate-400 hover:text-slate-700">
            <X size={16} />
          </button>
        </form>
        {hits.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">{t('quickSearch.empty')}</p>
        ) : (
          <ul className="max-h-80 divide-y divide-[#f1ece1] overflow-y-auto">
            {hits.map(({ node }) => (
              <li key={node.id}>
                <button
                  type="button"
                  onClick={() => openNode(node.id)}
                  className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm hover:bg-[#f7f4ec]"
                >
                  <span className="font-semibold text-[#1b2a41]">{node.lemma}</span>
                  <span className="truncate text-slate-500">{node.jaSummary}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-[#e5dfd3] bg-[#f7f4ec] px-3 py-1.5 text-[11px] text-slate-500">
          {t('quickSearch.hint')}
        </div>
      </div>
    </div>
  );
}
