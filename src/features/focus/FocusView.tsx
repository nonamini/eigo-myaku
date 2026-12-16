import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import type { GraphEdge, GraphNode, Relation } from '../../types';
import { nodeLabel, nodeSummary } from '../../components/nodeDisplay';
import NeighborCard from './NeighborCard';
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

export default function FocusView({ focusId }: { focusId: string }) {
  const { t } = useTranslation();
  const nodes = useAppStore((s) => s.nodes);
  const edges = useAppStore((s) => s.edges);
  const unfocus = useAppStore((s) => s.unfocus);

  const center = nodes.find((n) => n.id === focusId);
  if (!center) return null;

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

  return (
    <section className="mx-auto max-w-3xl space-y-4 p-4">
      <button type="button" onClick={unfocus} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} />
        {t('focus.back')}
      </button>

      <div>
        <h3 className="mb-1 text-xs font-semibold text-slate-500">{t('focus.core')}</h3>
        {cores.length === 0 ? (
          <p className="text-xs text-slate-400">{t('focus.none')}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {cores.map(({ node }) => {
              const f = family(node.id);
              return (
                <NeighborCardWrapper key={node.id} node={node} caption={t('focus.family', f)} />
              );
            })}
          </div>
        )}
      </div>

      <article className="rounded-xl border-2 border-slate-800 bg-white p-4 shadow">
        <div className="text-xs text-slate-500">{t(`focus.type.${center.type}`)}</div>
        <h2 className="text-2xl font-bold text-slate-800">{nodeLabel(center)}</h2>
        <p className="text-slate-600">{nodeSummary(center)}</p>
        {center.type === 'word' && (
          <>
            <p className="mt-2 text-sm text-slate-600">{center.nuanceNote}</p>
            {center.onomatopoeia.length > 0 && (
              <p className="mt-1 text-sm text-slate-500">{center.onomatopoeia.join(' / ')}</p>
            )}
          </>
        )}
        {center.type === 'phrasal_verb' && (
          <p className="mt-2 text-sm text-slate-600">
            {center.particleCoreJa ? t('focus.particle', { particle: center.particle, core: center.particleCoreJa }) : t('focus.particleOnly', { particle: center.particle })}
          </p>
        )}
        {center.type === 'word' && !center.isDeepDived && <DeepDiveButton id={center.id} />}
      </article>

      {sections.map((s) => {
        const list = bySection(s);
        return (
          <div key={s}>
            <h3 className="mb-1 text-xs font-semibold text-slate-500">{t(`focus.${s}`)}</h3>
            {list.length === 0 ? (
              <p className="text-xs text-slate-400">{t('focus.none')}</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {list.map(({ node, edge }) => (
                  <NeighborCard key={node.id} node={node} edge={edge} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}

function NeighborCardWrapper({ node, caption }: { node: GraphNode; caption: string }) {
  return (
    <div className="min-w-32">
      <NeighborCard node={node} />
      <div className="mt-1 text-xs text-slate-500">{caption}</div>
    </div>
  );
}
