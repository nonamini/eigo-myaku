import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link2 } from 'lucide-react';
import type { ExtractedWord } from '../../ai/schemas';
import type { Sentence } from '../../types';
import { classify, joinPhrasal, type MatchState } from '../../domain/importWords';
import { useAppStore } from '../../stores/appStore';
import { CORE_CONCEPTS } from '../../data/coreConcepts';

interface Row {
  word: ExtractedWord;
  checked: boolean;
}

interface Props {
  sentence: Sentence;
  words: ExtractedWord[];
}

export default function ImportConfirm({ sentence, words }: Props) {
  const { t } = useTranslation();
  const nodes = useAppStore((s) => s.nodes);
  const commitImport = useAppStore((s) => s.commitImport);
  const setTab = useAppStore((s) => s.setTab);

  const [rows, setRows] = useState<Row[]>(() => words.map((word) => ({ word, checked: classify(word, nodes) !== 'known' })));
  const [joinFrom, setJoinFrom] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const coreLabel = (id: string | null): string => CORE_CONCEPTS.find((c) => c.id === id)?.labelJa ?? '';

  const toggle = (i: number) => setRows((rs) => rs.map((r, k) => (k === i ? { ...r, checked: !r.checked } : r)));

  const join = (i: number) => {
    if (joinFrom === null) {
      setJoinFrom(i);
      return;
    }
    if (joinFrom === i) {
      setJoinFrom(null);
      return;
    }
    const [a, b] = joinFrom < i ? [joinFrom, i] : [i, joinFrom];
    setRows((rs) => {
      const first = rs[a];
      const second = rs[b];
      if (!first || !second) return rs;
      const merged: Row = { word: joinPhrasal(first.word, second.word), checked: true };
      const next = rs.filter((_, k) => k !== b);
      next[a] = merged;
      return next;
    });
    setJoinFrom(null);
  };

  const confirm = async () => {
    setBusy(true);
    try {
      await commitImport(
        sentence,
        rows.filter((r) => r.checked).map((r) => r.word),
      );
      setDone(true);
    } finally {
      setBusy(false);
    }
  };

  const badge = (state: MatchState): string | null =>
    state === 'known' ? t('import.known') : state === 'hidden' ? t('import.hidden') : null;

  if (done) {
    return (
      <div className="flex items-center justify-between rounded bg-emerald-50 p-3 text-sm text-emerald-800">
        <span>{t('import.done')}</span>
        <button type="button" className="underline" onClick={() => setTab('board')}>
          {t('import.toBoard')}
        </button>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-xs font-semibold text-slate-500">{t('import.title')}</h3>
      <p className="text-xs text-slate-400">{t('import.help')}</p>
      <ul className="mt-1 divide-y divide-slate-100 text-sm">
        {rows.map((r, i) => {
          const state = classify(r.word, nodes);
          const b = badge(state);
          return (
            <li key={`${r.word.surface}-${i}`} className={`flex items-center gap-2 py-1 ${state === 'known' && !r.checked ? 'opacity-50' : ''}`}>
              <input type="checkbox" checked={r.checked} onChange={() => toggle(i)} aria-label={r.word.lemma} />
              <span className="flex-1">
                <span className="font-semibold text-slate-800">{r.word.lemma}</span>{' '}
                <span className="text-slate-500">{r.word.jaSummary}</span>
                {b && <span className="ml-2 rounded bg-slate-100 px-1 text-xs text-slate-500">{b}</span>}
              </span>
              <span className="text-xs text-slate-400">{coreLabel(r.word.coreConceptId)}</span>
              <button
                type="button"
                onClick={() => join(i)}
                aria-label={t('import.join')}
                className={`rounded p-1 ${joinFrom === i ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-700'}`}
              >
                <Link2 size={14} />
              </button>
            </li>
          );
        })}
      </ul>
      {joinFrom !== null && <p className="mt-1 text-xs text-slate-500">{t('import.joinHint')}</p>}
      <button
        type="button"
        disabled={busy || rows.every((r) => !r.checked)}
        onClick={() => void confirm()}
        className="mt-3 rounded bg-slate-800 px-4 py-2 text-sm text-white disabled:opacity-40"
      >
        {t('import.confirm', { count: rows.filter((r) => r.checked).length })}
      </button>
    </div>
  );
}
