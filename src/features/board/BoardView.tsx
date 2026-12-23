import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Award, Compass, ImageDown, LayoutGrid, Link2, Lock, MapPin, Mountain, Sparkles, Wrench } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { computeContinents, connectionCount, findMissingLinks } from '../../domain/graph';
import { findRustyNodes, isRusty } from '../../domain/rust';
import { downloadRecordCard } from '../../utils/recordCard';
import type { PhrasalVerbNode, WordNode } from '../../types';

type ViewMode = 'continents' | 'list';

export default function BoardView() {
  const { t } = useTranslation();
  const nodes = useAppStore((s) => s.nodes);
  const edges = useAppStore((s) => s.edges);
  const stats = useAppStore((s) => s.stats);
  const focus = useAppStore((s) => s.focus);
  const importStarter = useAppStore((s) => s.importStarter);
  const [viewMode, setViewMode] = useState<ViewMode>('continents');

  const cards = useMemo(
    () => nodes.filter((n): n is WordNode | PhrasalVerbNode => (n.type === 'word' || n.type === 'phrasal_verb') && n.status === 'unlocked'),
    [nodes],
  );
  const continents = useMemo(() => computeContinents(nodes, edges), [nodes, edges]);
  const missingLinks = useMemo(() => findMissingLinks(nodes, edges), [nodes, edges]);
  const rustyNodes = useMemo(() => findRustyNodes(nodes), [nodes]);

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

  const renderCard = (n: WordNode | PhrasalVerbNode) => {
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
                  title={t(`rank.tooltip.${n.rank}`)}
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
            {isRusty(n) && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-100 px-2 py-0.5 font-medium text-orange-800">
                <Wrench size={10} />
                {t('rust.badge')}
              </span>
            )}
          </div>
        </button>
      </li>
    );
  };

  const exportRecord = () => {
    const goldCount = cards.filter((c) => c.rank === 'gold').length;
    const silverCount = cards.filter((c) => c.rank === 'silver').length;
    const exCount = cards.filter((c) => c.type === 'word' && c.isExSlot).length;
    downloadRecordCard({
      title: t('app.title'),
      subtitle: t('recordCard.subtitle'),
      unlockedCount: stats.unlockedCount,
      islandCount: stats.islandCount,
      largestContinent: stats.largestContinent,
      goldCount,
      silverCount,
      exCount,
      labels: {
        unlocked: t('status.unlocked'),
        islands: t('status.islands'),
        continent: t('status.continent'),
        gold: t('recordCard.gold'),
        silver: t('recordCard.silver'),
        ex: t('recordCard.ex'),
      },
    });
  };

  return (
    <section className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={exportRecord}
          className="inline-flex items-center gap-1 rounded-full border border-[#ddd5c7] bg-[#fffdf8] px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-[#0d9488] hover:text-[#1b2a41]"
        >
          <ImageDown size={12} />
          {t('recordCard.download')}
        </button>
        <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setViewMode('continents')}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
            viewMode === 'continents'
              ? 'bg-[#1b2a41] text-white'
              : 'border border-[#ddd5c7] bg-[#fffdf8] text-slate-600 hover:border-[#0d9488]'
          }`}
        >
          <Mountain size={12} />
          {t('board.viewContinents')}
        </button>
        <button
          type="button"
          onClick={() => setViewMode('list')}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
            viewMode === 'list'
              ? 'bg-[#1b2a41] text-white'
              : 'border border-[#ddd5c7] bg-[#fffdf8] text-slate-600 hover:border-[#0d9488]'
          }`}
        >
          <LayoutGrid size={12} />
          {t('board.viewList')}
        </button>
        </div>
      </div>

      {rustyNodes.length > 0 && (
        <div className="rounded-xl border border-orange-200 bg-orange-50/80 p-3">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-orange-900">
            <Wrench size={13} className="text-orange-600" />
            {t('rust.bannerTitle')}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {rustyNodes.slice(0, 5).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => focus(n.id)}
                className="rounded-lg border border-orange-300 bg-[#fffdf8] px-2.5 py-1 text-xs font-medium text-[#1b2a41] transition hover:border-orange-500"
              >
                {n.lemma}
              </button>
            ))}
          </div>
        </div>
      )}

      {missingLinks.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-900">
            <Sparkles size={13} className="text-amber-600" />
            {t('board.missingLinkTitle')}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {missingLinks.map((h, idx) => (
              <button
                key={`${h.kind}-${idx}`}
                type="button"
                onClick={() => focus(h.focusNodeId)}
                className="rounded-lg border border-amber-300 bg-[#fffdf8] px-2.5 py-1 text-left text-xs text-[#1b2a41] transition hover:border-amber-500"
              >
                {h.kind === 'locked_bridge'
                  ? t('board.missingLinkLocked', { a: h.pairLabels[0], b: h.pairLabels[1] })
                  : t('board.missingLinkCore', { a: h.pairLabels[0], b: h.pairLabels[1], core: h.targetLabel })}
              </button>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'list' ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{cards.map(renderCard)}</ul>
      ) : (
        <div className="space-y-4">
          {continents.map((c, idx) => {
            const members = c.nodeIds
              .map((id) => cards.find((card) => card.id === id))
              .filter((x): x is WordNode | PhrasalVerbNode => x !== undefined);
            if (members.length === 0) return null;
            const isIsland = c.size === 1;
            return (
              <div key={c.id} className="rounded-2xl border border-[#ddd5c7] bg-[#fffdf8]/70 p-3.5">
                <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-[#1b2a41]">
                  {isIsland ? <MapPin size={13} className="text-amber-600" /> : <Mountain size={13} className="text-[#0d9488]" />}
                  {isIsland
                    ? t('board.islandTitle', { index: idx + 1 })
                    : t('board.continentTitle', { index: idx + 1, count: c.size })}
                </h3>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{members.map(renderCard)}</ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
