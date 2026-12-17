import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../stores/appStore';
import type { GraphEdge, GraphNode, PhrasalVerbNode, WordNode } from '../../types';
import { nodeLabel, nodeSummary } from '../../components/nodeDisplay';
import { GeminiError } from '../../ai/gemini';
import { InvalidAiResponseError } from '../../ai/schemas';
import { settingsStorage } from '../../storage/settings';

interface Props {
  node: GraphNode;
  edge?: GraphEdge;
}

type Mode = 'hint' | 'nohint';

function LockedCard({ node, edge }: { node: WordNode | PhrasalVerbNode; edge?: GraphEdge }) {
  const { t } = useTranslation();
  const solve = useAppStore((s) => s.solve);
  const judgeAlternative = useAppStore((s) => s.judgeAlternative);
  const [missed, setMissed] = useState<string | null>(null);
  const [judging, setJudging] = useState(false);
  const [diffHint, setDiffHint] = useState<string | null>(null);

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
  const [mode, setMode] = useState<Mode>('hint');
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const canType = node.type === 'word';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await solve(node.id, mode, input);
    setFeedback(t(`solve.${res}`));
    setMissed(res === 'miss' && input.trim() !== '' ? input : null);
    setDiffHint(null);
    if (res !== 'miss') setInput('');
  };

  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3">
      <div className="font-mono text-lg text-slate-400">{t('solve.unknown')}</div>
      {edge?.modifier?.ja && <div className="text-xs text-slate-500">{edge.modifier.ja}</div>}
      {canType && mode === 'hint' && <div className="mt-1 font-mono text-sm text-slate-600">{node.hintMask}</div>}
      {canType && (
        <form onSubmit={(e) => void submit(e)} className="mt-2 flex flex-wrap gap-1">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('solve.placeholder')}
            className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1 text-sm"
          />
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value === 'nohint' ? 'nohint' : 'hint')}
            className="rounded border border-slate-300 px-1 text-xs"
          >
            <option value="hint">{t('solve.modeHint')}</option>
            <option value="nohint">{t('solve.modeNoHint')}</option>
          </select>
          <button type="submit" className="rounded bg-slate-800 px-2 py-1 text-xs text-white">
            {t('solve.submit')}
          </button>
        </form>
      )}
      <button
        type="button"
        onClick={() => void solve(node.id, 'auto')}
        className="mt-2 text-xs text-slate-500 underline"
      >
        {t('solve.auto')}
      </button>
      {canType && missed !== null && settingsStorage.getApiKey() !== '' && (
        <button type="button" disabled={judging} onClick={() => void askAi()} className="mt-1 block text-xs text-amber-700 underline disabled:opacity-40">
          {judging ? t('judge.asking') : t('judge.ask')}
        </button>
      )}
      {feedback && <div className="mt-1 text-xs text-slate-600">{feedback}</div>}
      {diffHint && <div className="mt-1 text-xs text-amber-800">{diffHint}</div>}
    </div>
  );
}

export default function NeighborCard({ node, edge }: Props) {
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
      className="w-full rounded-lg border border-slate-200 bg-white p-3 text-left shadow-sm hover:border-slate-400"
    >
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-800">
          {nodeLabel(node)}
          {node.type === 'word' && node.isExSlot && <span className="ml-2 rounded bg-amber-100 px-1 text-xs text-amber-700">{t('judge.ex')}</span>}
        </span>
        {rank && rank !== 'normal' && (
          <span className={rank === 'gold' ? 'text-xs text-yellow-600' : 'text-xs text-slate-500'}>{t(`rank.${rank}`)}</span>
        )}
      </div>
      <div className="text-sm text-slate-500">{nodeSummary(node)}</div>
      {edge?.modifier?.ja && <div className="text-xs text-slate-400">{edge.modifier.ja}</div>}
      {edge?.modifier?.formula && <div className="text-xs text-slate-400">{edge.modifier.formula}</div>}
    </button>
  );
}
