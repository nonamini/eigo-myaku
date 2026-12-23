import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Award, BookOpen, Compass, FlaskConical, GitBranch, Layers, Sparkles, Wrench } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import type { GraphEdge, GraphNode, Relation, WordNode } from '../../types';
import { nodeLabel, nodeSummary } from '../../components/nodeDisplay';
import SpeakButton from '../../components/SpeakButton';
import { normalizeLemma } from '../../domain/identity';
import { isRusty } from '../../domain/rust';
import NeighborCard, { type AccentKind } from './NeighborCard';
import DeepDiveButton from './DeepDiveButton';

interface Neighbor {
  node: GraphNode;
  edge: GraphEdge;
}

type Section = 'manner' | 'phrasal' | 'etymology' | 'members';
const SECTION_OF: Partial<Record<Relation, Section>> = {
  MODIFIED_BY: 'manner',
  EQUIVALENT_TO: 'phrasal',
  PHRASAL_OF: 'phrasal',
  DERIVED_FROM: 'etymology',
  BELONGS_TO_CORE: 'members',
};

const SECTION_META: Record<Section, { badge: string; panel: string; icon: typeof GitBranch }> = {
  manner: { badge: 'text-teal-800', panel: 'border-teal-200/80 bg-teal-50/40', icon: GitBranch },
  phrasal: { badge: 'text-amber-800', panel: 'border-amber-200/80 bg-amber-50/40', icon: FlaskConical },
  etymology: { badge: 'text-indigo-800', panel: 'border-indigo-200/80 bg-indigo-50/40', icon: Layers },
  members: { badge: 'text-amber-900', panel: 'border-amber-200/80 bg-amber-50/40', icon: Compass },
};

export default function FocusView({ focusId }: { focusId: string }) {
  const { t } = useTranslation();
  const nodes = useAppStore((s) => s.nodes);
  const edges = useAppStore((s) => s.edges);
  const sentences = useAppStore((s) => s.sentences);
  const focus = useAppStore((s) => s.focus);
  const unfocus = useAppStore((s) => s.unfocus);
  const updateMemo = useAppStore((s) => s.updateMemo);
  const markReviewed = useAppStore((s) => s.markReviewed);

  const center = nodes.find((n) => n.id === focusId);
  const [memo, setMemo] = useState(center?.type === 'word' ? (center.memo ?? '') : '');
  const [memoSaved, setMemoSaved] = useState(false);

  useEffect(() => {
    setMemo(center?.type === 'word' ? (center.memo ?? '') : '');
    setMemoSaved(false);
  }, [focusId, center]);

  if (!center) return null;

  const sameLemmaSenses: WordNode[] =
    center.type === 'word'
      ? nodes
          .filter(
            (n): n is WordNode =>
              n.type === 'word' &&
              n.status === 'unlocked' &&
              normalizeLemma(n.lemma) === normalizeLemma(center.lemma),
          )
          .sort((a, b) => a.pos.localeCompare(b.pos) || a.senseIndex - b.senseIndex)
      : [];

  const appearedSentences =
    center.type === 'word' ? sentences.filter((s) => center.sentenceIds.includes(s.id)) : [];

  const saveMemo = async () => {
    if (center.type !== 'word') return;
    await updateMemo(center.id, memo);
    setMemoSaved(true);
  };

  const neighbors: Neighbor[] = [];
  for (const edge of edges) {
    const otherId = edge.source === focusId ? edge.target : edge.target === focusId ? edge.source : null;
    const node = otherId ? nodes.find((n) => n.id === otherId) : undefined;
    if (node) neighbors.push({ node, edge });
  }

  const cores = neighbors.filter((n) => n.node.type === 'concept');
  const bySection = (s: Section): Neighbor[] =>
    neighbors.filter((n) => n.node.type !== 'concept' && SECTION_OF[n.edge.relation] === s);

  const family = (conceptId: string) => {
    const memberIds = edges.filter((e) => e.relation === 'BELONGS_TO_CORE' && e.target === conceptId).map((e) => e.source);
    const members = nodes.filter((n) => memberIds.includes(n.id));
    const done = members.filter((n) => (n.type === 'word' || n.type === 'phrasal_verb') && n.status === 'unlocked').length;
    return { done, total: members.length };
  };

  const sections: Section[] =
    center.type === 'concept' ? ['members'] : ['manner', 'phrasal', 'etymology'];

  const centerRank = center.type === 'word' || center.type === 'phrasal_verb' ? center.rank : null;

  return (
    <section className="mx-auto max-w-3xl space-y-4 p-4">
      <button
        type="button"
        onClick={unfocus}
        className="inline-flex items-center gap-1 rounded-full border border-[#ddd5c7] bg-[#fffdf8] px-3 py-1 text-xs font-medium text-slate-600 shadow-sm transition hover:border-[#1b2a41] hover:text-[#1b2a41]"
      >
        <ArrowLeft size={13} />
        {t('focus.back')}
      </button>

      <div>
        <h3 className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
          <Compass size={13} />
          {t('focus.core')}
        </h3>
        {cores.length === 0 ? (
          <p className="text-xs text-slate-400">{t('focus.none')}</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {cores.map(({ node }) => {
              const f = family(node.id);
              const pct = f.total > 0 ? Math.round((f.done / f.total) * 100) : 0;
              return (
                <div key={node.id} className="min-w-44 flex-1">
                  <NeighborCard node={node} accent="core" />
                  <div className="mt-1.5 flex items-center gap-2 px-1">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e5dfd3]">
                      <div className="h-full rounded-full bg-[#0d9488] transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">{t('focus.family', f)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {cores.length > 0 && (
        <div className="flex justify-center" aria-hidden="true">
          <svg width="24" height="22" viewBox="0 0 24 22" fill="none">
            <line x1="12" y1="0" x2="12" y2="18" stroke="#94a3b8" strokeWidth="2" strokeDasharray="3 3" />
            <circle cx="12" cy="19" r="3" fill="#0d9488" />
          </svg>
        </div>
      )}

      <article className="overflow-hidden rounded-2xl border-2 border-[#1b2a41] bg-[#fffdf8] shadow-md">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#1b2a41] via-[#0d9488] to-[#d97706]" />
        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[#1b2a41]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1b2a41]">
              {t(`focus.type.${center.type}`)}
            </span>
            <div className="flex items-center gap-1.5">
              {center.type === 'word' && center.isExSlot && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  <Sparkles size={11} />
                  {t('judge.ex')}
                </span>
              )}
              {centerRank && centerRank !== 'normal' && (
                <span
                  title={t(`rank.tooltip.${centerRank}`)}
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    centerRank === 'gold' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  <Award size={11} />
                  {t(`rank.${centerRank}`)}
                </span>
              )}
            </div>
          </div>

          <div className="mt-2 flex items-center gap-2.5">
            <h2 className="text-3xl font-bold tracking-tight text-[#1b2a41]">{nodeLabel(center)}</h2>
            {(center.type === 'word' || center.type === 'phrasal_verb') && <SpeakButton text={center.lemma} />}
          </div>
          <p className="mt-0.5 text-base font-medium text-slate-600">{nodeSummary(center)}</p>

          {sameLemmaSenses.length > 1 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500">{t('focus.senses')}:</span>
              {sameLemmaSenses.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => focus(s.id)}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                    s.id === center.id
                      ? 'bg-[#1b2a41] text-white'
                      : 'border border-[#ddd5c7] bg-white text-slate-600 hover:border-[#0d9488]'
                  }`}
                >
                  {s.pos} #{s.senseIndex}
                </button>
              ))}
            </div>
          )}

          {center.type === 'word' && (
            <>
              {center.nuanceNote && <p className="mt-3 text-sm leading-relaxed text-slate-700">{center.nuanceNote}</p>}
              {center.onomatopoeia.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {center.onomatopoeia.map((o) => (
                    <span key={o} className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                      {o}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
          {center.type === 'phrasal_verb' && (
            <p className="mt-3 text-sm font-medium text-amber-900">
              {center.particleCoreJa
                ? t('focus.particle', { particle: center.particle, core: center.particleCoreJa })
                : t('focus.particleOnly', { particle: center.particle })}
            </p>
          )}
          {center.type === 'word' && !center.isDeepDived && <DeepDiveButton id={center.id} />}

          {(center.type === 'word' || center.type === 'phrasal_verb') && isRusty(center) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-900">
                <Wrench size={13} className="text-orange-600" />
                {t('rust.cardPrompt')}
              </span>
              <button
                type="button"
                onClick={() => void markReviewed(center.id)}
                className="rounded-md bg-orange-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-orange-700"
              >
                {t('rust.polish')}
              </button>
            </div>
          )}

          {center.type === 'word' && (
            <div className="mt-4 space-y-3 border-t border-[#e5dfd3] pt-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500">
                  {t('focus.memo')}
                  <textarea
                    value={memo}
                    onChange={(e) => {
                      setMemo(e.target.value);
                      setMemoSaved(false);
                    }}
                    placeholder={t('focus.memoPlaceholder')}
                    rows={2}
                    className="mt-1 w-full rounded-lg border border-[#ddd5c7] bg-white px-2.5 py-1.5 text-sm font-normal text-[#1b2a41] focus:border-[#0d9488] focus:outline-none"
                  />
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void saveMemo()}
                    className="rounded-md bg-[#1b2a41] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2a3f5f]"
                  >
                    {t('focus.memoSave')}
                  </button>
                  {memoSaved && <span className="text-xs text-emerald-700">{t('focus.memoSaved')}</span>}
                </div>
              </div>

              {appearedSentences.length > 0 && (
                <div>
                  <h3 className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <BookOpen size={12} />
                    {t('focus.sentences')}
                  </h3>
                  <ul className="space-y-1.5">
                    {appearedSentences.map((s) => {
                      const enText = s.direction === 'en_to_ja' ? s.original : s.aiTranslation;
                      return (
                        <li key={s.id} className="flex items-start justify-between gap-2 rounded-lg bg-[#f7f4ec] px-2.5 py-1.5 text-xs">
                          <div>
                            <p className="font-medium text-[#1b2a41]">{s.original}</p>
                            <p className="text-slate-500">{s.aiTranslation}</p>
                          </div>
                          <SpeakButton text={enText} />
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </article>

      <div className="flex justify-center" aria-hidden="true">
        <svg width="240" height="22" viewBox="0 0 240 22" fill="none">
          <path d="M120 0V11M120 11H28V22M120 11V22M120 11H212V22" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="28" cy="20" r="2.5" fill="#0d9488" />
          <circle cx="120" cy="20" r="2.5" fill="#d97706" />
          <circle cx="212" cy="20" r="2.5" fill="#4f46e5" />
        </svg>
      </div>

      <div className="space-y-4">
        {sections.map((s) => {
          const list = bySection(s);
          const meta = SECTION_META[s];
          const Icon = meta.icon;
          const accent: AccentKind = s;
          return (
            <div key={s} className={`rounded-2xl border p-3.5 ${meta.panel}`}>
              <h3 className={`mb-2.5 flex items-center gap-1.5 text-xs font-bold ${meta.badge}`}>
                <Icon size={14} />
                {t(`focus.${s}`)}
              </h3>
              {list.length === 0 ? (
                <p className="text-xs text-slate-400">{t('focus.none')}</p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {list.map(({ node, edge }) => (
                    <NeighborCard key={node.id} node={node} edge={edge} accent={accent} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
