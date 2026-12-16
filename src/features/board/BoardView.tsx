import { useTranslation } from 'react-i18next';
import { Link2 } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { connectionCount } from '../../domain/graph';

export default function BoardView() {
  const { t } = useTranslation();
  const nodes = useAppStore((s) => s.nodes);
  const edges = useAppStore((s) => s.edges);
  const focus = useAppStore((s) => s.focus);
  const importStarter = useAppStore((s) => s.importStarter);

  const cards = nodes.filter(
    (n) => (n.type === 'word' || n.type === 'phrasal_verb') && n.status === 'unlocked',
  );
  const lockedCount = (id: string): number => {
    const ids = new Set<string>();
    for (const e of edges) {
      const other = e.source === id ? e.target : e.target === id ? e.source : null;
      const node = other ? nodes.find((n) => n.id === other) : undefined;
      if ((node?.type === 'word' || node?.type === 'phrasal_verb') && node.status === 'locked') ids.add(node.id);
    }
    return ids.size;
  };

  if (cards.length === 0) {
    return (
      <section className="mx-auto max-w-md p-8 text-center">
        <h2 className="text-lg font-semibold text-slate-800">{t('board.emptyTitle')}</h2>
        <p className="mt-2 text-sm text-slate-500">{t('board.emptyBody')}</p>
        <button
          type="button"
          onClick={() => void importStarter()}
          className="mt-4 rounded bg-slate-800 px-4 py-2 text-sm text-white hover:bg-slate-700"
        >
          {t('board.importStarter')}
        </button>
      </section>
    );
  }

  return (
    <ul className="mx-auto grid max-w-3xl grid-cols-2 gap-3 p-4 sm:grid-cols-3">
      {cards.map((n) => {
        if (n.type !== 'word' && n.type !== 'phrasal_verb') return null;
        const links = connectionCount(n.id, edges, nodes);
        return (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => focus(n.id)}
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-left shadow-sm hover:border-slate-400"
            >
              <div className="font-semibold text-slate-800">{n.lemma}</div>
              <div className="text-sm text-slate-500">{n.jaSummary}</div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Link2 size={12} />
                  {t('board.connections', { count: links })}
                </span>
                {!n.isDeepDived && <span className="rounded bg-amber-100 px-1 text-amber-700">{t('board.unexplored')}</span>}
                {lockedCount(n.id) > 0 && <span>{t('board.locked', { count: lockedCount(n.id) })}</span>}
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
