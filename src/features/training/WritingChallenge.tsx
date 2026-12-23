import { useMemo, useState, type FormEvent } from 'react';
import { Shuffle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../stores/appStore';
import { evaluateWriting, pickChallengeWords, type WritingFeedback } from '../../ai/writingChallenge';
import { GeminiError } from '../../ai/gemini';
import { InvalidAiResponseError } from '../../ai/schemas';
import { settingsStorage } from '../../storage/settings';
import SpeakButton from '../../components/SpeakButton';

export default function WritingChallenge() {
  const { t } = useTranslation();
  const nodes = useAppStore((s) => s.nodes);
  const focus = useAppStore((s) => s.focus);
  const markReviewed = useAppStore((s) => s.markReviewed);
  const setTab = useAppStore((s) => s.setTab);

  const [seed, setSeed] = useState(0);
  const targets = useMemo(() => {
    void seed;
    return pickChallengeWords(nodes, 3);
  }, [nodes, seed]);

  const [sentence, setSentence] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);

  const reroll = () => {
    setSeed((s) => s + 1);
    setFeedback(null);
    setError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sentence.trim() === '' || targets.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const res = await evaluateWriting({
        apiKey: settingsStorage.getApiKey(),
        model: settingsStorage.getModel(),
        targetWords: targets,
        sentence,
      });
      setFeedback(res);
      for (const w of targets) {
        await markReviewed(w.id);
      }
    } catch (err) {
      setFeedback(null);
      if (err instanceof GeminiError) setError(t(`training.error.${err.kind}`));
      else if (err instanceof InvalidAiResponseError) setError(t('training.error.bad_response'));
      else setError(t('training.error.unknown'));
    } finally {
      setBusy(false);
    }
  };

  if (targets.length < 2) {
    return (
      <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf8] p-4 text-sm text-slate-600">
        {t('challenge.needMore')}
      </div>
    );
  }

  const noKey = settingsStorage.getApiKey() === '';

  return (
    <div className="space-y-4">
      {noKey && (
        <p className="rounded bg-amber-50 p-3 text-sm text-amber-800">
          {t('training.noKey')}{' '}
          <button type="button" className="underline" onClick={() => setTab('settings')}>
            {t('training.openSettings')}
          </button>
        </p>
      )}

      <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf8] p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-500">{t('challenge.targets')}</h3>
          <button
            type="button"
            onClick={reroll}
            className="inline-flex items-center gap-1 rounded border border-[#ddd5c7] bg-white px-2.5 py-1 text-xs text-slate-700 hover:border-[#0d9488]"
          >
            <Shuffle size={12} />
            {t('challenge.reroll')}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {targets.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => focus(w.id)}
              className="rounded-lg border border-[#0d9488]/40 bg-teal-50/60 px-3 py-1.5 text-left text-sm hover:border-[#0d9488]"
            >
              <span className="font-semibold text-[#1b2a41]">{w.lemma}</span>{' '}
              <span className="text-xs text-slate-500">{w.jaSummary}</span>
            </button>
          ))}
        </div>

        <form onSubmit={(e) => void submit(e)} className="mt-3 space-y-2">
          <label className="block text-sm">
            <span className="text-slate-700">{t('challenge.inputLabel')}</span>
            <textarea
              value={sentence}
              onChange={(e) => setSentence(e.target.value)}
              rows={3}
              placeholder={t('challenge.placeholder')}
              className="mt-1 w-full rounded border border-[#ddd5c7] bg-white px-2.5 py-1.5 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={busy || sentence.trim() === ''}
            className="rounded bg-[#1b2a41] px-4 py-2 text-sm text-white disabled:opacity-40"
          >
            {busy ? t('training.sending') : t('challenge.submit')}
          </button>
        </form>
      </div>

      {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {feedback && (
        <div className="space-y-2 rounded-lg border border-[#ddd5c7] bg-[#fffdf8] p-4">
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className={`rounded-full px-2.5 py-0.5 ${feedback.usedAll ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {feedback.usedAll ? t('challenge.usedAllYes') : t('challenge.usedAllNo')}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
              {t(`challenge.naturalness.${feedback.naturalness}`)}
            </span>
          </div>
          <p className="text-sm text-slate-700">{feedback.feedbackJa}</p>
          {feedback.improvedEn && (
            <div className="flex items-start justify-between gap-2 rounded bg-[#f7f4ec] px-3 py-2 text-sm">
              <div>
                <div className="text-xs font-semibold text-slate-500">{t('challenge.improved')}</div>
                <p className="font-medium text-[#1b2a41]">{feedback.improvedEn}</p>
              </div>
              <SpeakButton text={feedback.improvedEn} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
