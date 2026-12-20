import { useTranslation } from 'react-i18next';
import { Award, Compass, Link2, Lock, Sparkles } from 'lucide-react';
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
        <div className="rounded-2xl border border-[#ddd5c7] bg-[#fffdf8] p-6 shadow-sm">
          <Compass size={28} className="mx-auto text-[#0d9488]" />
          <h2 className="mt-3 text-lg font-semibold text-[#1b2a41]">{t('board.emptyTitle')}</h2>
          <p className="mt-2 text-sm text-slate-500">{t('board.emptyBody')}</p>
          <button
            type="button"
            onClick={() => void importStarter()}
            className="mt-4 rounded-lg bg-[#1b2a41] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#2a3f5f]"
          >
            {t('board.importStarter')}
          </button>
        </div>
      </section>
    );
  }

  return (
    <ul className="mx-auto grid max-w-3xl grid-cols-2 gap-3 p-4 sm:grid-cols-3">
      {cards.map((n) => {
        if (n.type !== 'word' && n.type !== 'phrasal_verb') return null;
        const links = connectionCount(n.id, edges, nodes);
        const hidden = lockedCount(n.id);
        return (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => focus(n.id)}
              className="w-full rounded-xl border border-[#ddd5c7] bg-[#fffdf8] p-3.5 text-left shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-[#0d9488] hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-1">
                <span className="font-semibold text-[#1b2a41]">{n.lemma}</span>
                <span className="flex items-center gap-1">
                  {n.type === 'word' && n.isExSlot && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      <Sparkles size={9} />
                      {t('judge.ex')}
                    </span>
                  )}
                  {n.rank !== 'normal' && (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        n.rank === 'gold' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      <Award size={9} />
                      {t(`rank.${n.rank}`)}
                    </span>
                  )}
                </span>
              </div>
              <div className="mt-0.5 text-sm text-slate-600">{n.jaSummary}</div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5">
                  <Link2 size={11} className="text-[#0d9488]" />
                  {t('board.connections', { count: links })}
                </span>
                {!n.isDeepDived && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                    {t('board.unexplored')}
                  </span>
                )}
                {hidden > 0 && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#f1ece1] px-2 py-0.5 text-[#475569]">
                    <Lock size={10} />
                    {t('board.locked', { count: hidden })}
                  </span>
                )}
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
