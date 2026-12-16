import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { processOne } from '../../ai/processOne';
import { GeminiError } from '../../ai/gemini';
import { InvalidAiResponseError, type Direction, type ProcessOneResult } from '../../ai/schemas';
import { settingsStorage } from '../../storage/settings';
import { useAppStore } from '../../stores/appStore';
import { CORE_CONCEPTS } from '../../data/coreConcepts';

export default function TrainingView() {
  const { t } = useTranslation();
  const setTab = useAppStore((s) => s.setTab);
  const recordSentence = useAppStore((s) => s.recordSentence);

  const [direction, setDirection] = useState<Direction>('en_to_ja');
  const [original, setOriginal] = useState('');
  const [mine, setMine] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessOneResult | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (original.trim() === '') return;
    setBusy(true);
    setError(null);
    try {
      const res = await processOne({
        apiKey: settingsStorage.getApiKey(),
        model: settingsStorage.getModel(),
        original,
        direction,
        userTranslation: mine,
      });
      setResult(res);
      await recordSentence({
        id: `sent_${Date.now()}`,
        direction,
        original: original.trim(),
        ...(mine.trim() !== '' ? { userTranslation: mine.trim() } : {}),
        aiTranslation: res.aiTranslation,
        ...(res.meaningVerdict ? { meaningVerdict: res.meaningVerdict } : {}),
        ...(res.upgradeSuggestion ? { upgradeSuggestion: res.upgradeSuggestion } : {}),
        wordIds: [],
        createdAt: Date.now(),
      });
    } catch (err) {
      setResult(null);
      if (err instanceof GeminiError) setError(t(`training.error.${err.kind}`));
      else if (err instanceof InvalidAiResponseError) setError(t('training.error.bad_response'));
      else setError(t('training.error.unknown'));
    } finally {
      setBusy(false);
    }
  };

  const coreLabel = (id: string | null): string => CORE_CONCEPTS.find((c) => c.id === id)?.labelJa ?? '-';
  const noKey = settingsStorage.getApiKey() === '';

  return (
    <section className="mx-auto max-w-3xl space-y-4 p-4">
      {noKey && (
        <p className="rounded bg-amber-50 p-3 text-sm text-amber-800">
          {t('training.noKey')}{' '}
          <button type="button" className="underline" onClick={() => setTab('settings')}>
            {t('training.openSettings')}
          </button>
        </p>
      )}
      <form onSubmit={(e) => void submit(e)} className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex gap-2 text-sm">
          {(['en_to_ja', 'ja_to_en'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDirection(d)}
              className={`rounded px-3 py-1 ${direction === d ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}
            >
              {t(`training.direction.${d}`)}
            </button>
          ))}
        </div>
        <label className="block text-sm">
          <span className="text-slate-700">{t('training.original')}</span>
          <textarea
            value={original}
            onChange={(e) => setOriginal(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-700">{t('training.mine')}</span>
          <textarea
            value={mine}
            onChange={(e) => setMine(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
          />
        </label>
        <button
          type="submit"
          disabled={busy || original.trim() === ''}
          className="rounded bg-slate-800 px-4 py-2 text-sm text-white disabled:opacity-40"
        >
          {busy ? t('training.sending') : t('training.submit')}
        </button>
      </form>

      {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {result && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
          <div>
            <h3 className="text-xs font-semibold text-slate-500">{t('training.aiTranslation')}</h3>
            <p className="text-slate-800">{result.aiTranslation}</p>
          </div>
          {result.meaningVerdict && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500">{t('training.verdictTitle')}</h3>
              <p className="text-slate-800">{t(`training.verdict.${result.meaningVerdict}`)}</p>
            </div>
          )}
          {result.upgradeSuggestion && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500">{t('training.upgrade')}</h3>
              <p className="text-slate-800">{result.upgradeSuggestion}</p>
            </div>
          )}
          <div>
            <h3 className="text-xs font-semibold text-slate-500">{t('training.words')}</h3>
            <ul className="mt-1 divide-y divide-slate-100 text-sm">
              {result.words.map((w) => (
                <li key={`${w.surface}-${w.lemma}`} className="flex justify-between py-1">
                  <span>
                    <span className="font-semibold text-slate-800">{w.lemma}</span>{' '}
                    <span className="text-slate-500">{w.jaSummary}</span>
                  </span>
                  <span className="text-xs text-slate-400">{coreLabel(w.coreConceptId)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
