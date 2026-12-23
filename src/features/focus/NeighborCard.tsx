import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Award, ChevronRight, Lock, Sparkles } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import type { GraphEdge, GraphNode, PhrasalVerbNode, WordNode } from '../../types';
import { nodeLabel, nodeSummary } from '../../components/nodeDisplay';
import { GeminiError } from '../../ai/gemini';
import { InvalidAiResponseError } from '../../ai/schemas';
import { settingsStorage } from '../../storage/settings';

export type AccentKind = 'manner' | 'phrasal' | 'etymology' | 'members' | 'core';

interface Props {
  node: GraphNode;
  edge?: GraphEdge;
  accent?: AccentKind;
}

type Mode = 'hint' | 'nohint';

const ACCENT_BORDER: Record<AccentKind, string> = {
  manner: 'border-l-4 border-l-[#0d9488]',
  phrasal: 'border-l-4 border-l-[#d97706]',
  etymology: 'border-l-4 border-l-[#4f46e5]',
  members: 'border-l-4 border-l-[#b45309]',
  core: 'border-l-4 border-l-[#1b2a41]',
};

function LockedCard({ node, edge }: { node: WordNode | PhrasalVerbNode; edge?: GraphEdge }) {
  const { t } = useTranslation();
  const solve = useAppStore((s) => s.solve);
  const judgeAlternative = useAppStore((s) => s.judgeAlternative);
  const [missed, setMissed] = useState<string | null>(null);
  const [judging, setJudging] = useState(false);
  const [diffHint, setDiffHint] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('nohint');
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const canType = node.type === 'word';

  const askAi = async () => {
    if (missed === null) return;
    setJudging(true);
    try {
      const v = await judgeAlternative(node.id, missed);
      if (v.valid) {
        setFeedback(t('judge.accepted', { word: v.lemma }));
        setDiffHint(v.diffHint === '' ? null : v.diffHint);
        setMissed(null);
        setInput('');
      } else {
        setFeedback(t('judge.rejected'));
        setMissed(null);
      }
    } catch (err) {
      if (err instanceof GeminiError) setFeedback(t(`training.error.${err.kind}`));
      else if (err instanceof InvalidAiResponseError) setFeedback(t('training.error.bad_response'));
      else setFeedback(t('training.error.unknown'));
    } finally {
      setJudging(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await solve(node.id, mode, input);
    setFeedback(t(`solve.${res}`));
    setMissed(res === 'miss' && input.trim() !== '' ? input : null);
    setDiffHint(null);
    if (res !== 'miss') setInput('');
  };

  return (
    <div className="rounded-xl border-2 border-dashed border-[#c7beab] bg-[#f1ece1] p-3.5 shadow-inner">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-base font-bold text-[#64748b]">
          <Lock size={14} className="text-[#94a3b8]" />
          {t('solve.unknown')}
        </span>
        {canType && mode === 'hint' && (
          <span className="rounded border border-[#ddd5c7] bg-[#fffdf8] px-2 py-0.5 font-mono text-xs font-semibold tracking-wider text-[#1b2a41]">
            {node.hintMask}
          </span>
        )}
      </div>
      {edge?.modifier?.ja && <div className="mt-1 text-xs font-medium text-[#475569]">{edge.modifier.ja}</div>}
      {canType && (
        <form onSubmit={(e) => void submit(e)} className="mt-2.5 flex flex-wrap gap-1.5">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('solve.placeholder')}
            className="min-w-0 flex-1 rounded-md border border-[#c7beab] bg-[#fffdf8] px-2.5 py-1 text-sm text-[#1b2a41] focus:border-[#0d9488] focus:outline-none"
          />
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value === 'nohint' ? 'nohint' : 'hint')}
            className="rounded-md border border-[#c7beab] bg-[#fffdf8] px-1.5 text-xs text-[#1b2a41]"
          >
            <option value="nohint">{t('solve.modeNoHint')}</option>
            <option value="hint">{t('solve.modeHint')}</option>
          </select>
          <button
            type="submit"
            className="rounded-md bg-[#1b2a41] px-2.5 py-1 text-xs font-medium text-white transition hover:bg-[#2a3f5f]"
          >
            {t('solve.submit')}
          </button>
        </form>
      )}
      <button
        type="button"
        onClick={() => void solve(node.id, 'auto')}
        className="mt-2 text-xs text-slate-500 underline hover:text-[#1b2a41]"
      >
        {t('solve.auto')}
      </button>
      {canType && missed !== null && settingsStorage.getApiKey() !== '' && (
        <button
          type="button"
          disabled={judging}
          onClick={() => void askAi()}
          className="mt-1 block text-xs font-medium text-amber-700 underline disabled:opacity-40"
        >
          {judging ? t('judge.asking') : t('judge.ask')}
        </button>
      )}
      {feedback && <div className="mt-1.5 text-xs font-medium text-[#1b2a41]">{feedback}</div>}
      {diffHint && <div className="mt-1 rounded bg-amber-50 p-1.5 text-xs text-amber-900">{diffHint}</div>}
    </div>
  );
}

export default function NeighborCard({ node, edge, accent = 'core' }: Props) {
  const { t } = useTranslation();
  const focus = useAppStore((s) => s.focus);

  if ((node.type === 'word' || node.type === 'phrasal_verb') && node.status === 'locked') {
    return <LockedCard node={node} edge={edge} />;
  }
  const rank = node.type === 'word' || node.type === 'phrasal_verb' ? node.rank : null;
  return (
    <button
      type="button"
      onClick={() => focus(node.id)}
      className={`group w-full rounded-xl border border-[#ddd5c7] bg-[#fffdf8] p-3.5 text-left shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-[#94a3b8] hover:shadow-md ${ACCENT_BORDER[accent]}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-1.5 font-semibold text-[#1b2a41]">
          {nodeLabel(node)}
          {node.type === 'word' && node.isExSlot && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
              <Sparkles size={10} />
              {t('judge.ex')}
            </span>
          )}
        </span>
        <span className="flex items-center gap-1.5">
          {rank && rank !== 'normal' && (
            <span
              title={t(`rank.tooltip.${rank}`)}
              className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                rank === 'gold' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'
              }`}
            >
              <Award size={10} />
              {t(`rank.${rank}`)}
            </span>
          )}
          <ChevronRight size={14} className="text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-600" />
        </span>
      </div>
      <div className="mt-0.5 text-sm text-slate-600">{nodeSummary(node)}</div>
      {edge?.modifier?.ja && <div className="mt-1 text-xs font-medium text-[#0f766e]">{edge.modifier.ja}</div>}
      {edge?.modifier?.formula && <div className="mt-1 font-mono text-xs text-indigo-700">{edge.modifier.formula}</div>}
    </button>
  );
}
