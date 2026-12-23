import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { processOne } from '../../ai/processOne';
import { generateSentenceAndAnalyze, generateSentenceOnly } from '../../ai/generateQuote';
import { GeminiError } from '../../ai/gemini';
import { InvalidAiResponseError, type Direction, type ProcessOneResult } from '../../ai/schemas';
import { filterUnusedQuotes, getAllQuotes, getDailyQuote, pickNextQuote } from '../../data/dailyQuotes';
import { loadCustomQuotes } from '../../storage/customQuotes';
import { settingsStorage } from '../../storage/settings';
import { useAppStore } from '../../stores/appStore';
import type { Sentence } from '../../types';
import SpeakButton from '../../components/SpeakButton';
import ImportConfirm from './ImportConfirm';
import AssistPanel from './AssistPanel';
import WritingChallenge from './WritingChallenge';

interface Outcome {
  result: ProcessOneResult;
  sentence: Sentence;
}

export default function TrainingView() {
  const { t } = useTranslation();
  const setTab = useAppStore((s) => s.setTab);
  const recordSentence = useAppStore((s) => s.recordSentence);
  const sentences = useAppStore((s) => s.sentences);

  const [mode, setMode] = useState<'translate' | 'challenge'>('translate');
  const allQuotes = useMemo(() => getAllQuotes(loadCustomQuotes()), []);
  const unusedPool = useMemo(
    () => filterUnusedQuotes(allQuotes, sentences.map((s) => s.original)),
    [allQuotes, sentences],
  );
  const activePool = unusedPool.length > 0 ? unusedPool : allQuotes;
  const [quote, setQuote] = useState(() => getDailyQuote(new Date(), activePool));
  const [genBusy, setGenBusy] = useState(false);

  useEffect(() => {
    if (!quote.id.startsWith('ai_') && unusedPool.length > 0 && !unusedPool.some((q) => q.id === quote.id)) {
      setQuote(getDailyQuote(new Date(), unusedPool));
    }
  }, [quote.id, unusedPool]);
  const [direction, setDirection] = useState<Direction>('en_to_ja');
  const [original, setOriginal] = useState('');
  const [mine, setMine] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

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
      const sentence: Sentence = {
        id: `sent_${Date.now()}`,
        direction,
        original: original.trim(),
        ...(mine.trim() !== '' ? { userTranslation: mine.trim() } : {}),
        aiTranslation: res.aiTranslation,
        ...(res.meaningVerdict ? { meaningVerdict: res.meaningVerdict } : {}),
        ...(res.upgradeSuggestion ? { upgradeSuggestion: res.upgradeSuggestion } : {}),
        wordIds: [],
        createdAt: Date.now(),
      };
      await recordSentence(sentence);
      setOutcome({ result: res, sentence });
    } catch (err) {
      setOutcome(null);
      if (err instanceof GeminiError) setError(t(`training.error.${err.kind}`));
      else if (err instanceof InvalidAiResponseError) setError(t('training.error.bad_response'));
      else setError(t('training.error.unknown'));
    } finally {
      setBusy(false);
    }
  };

  const noKey = settingsStorage.getApiKey() === '';
  const result = outcome?.result ?? null;

  const runGenOnly = async () => {
    setGenBusy(true);
    setError(null);
    try {
      const res = await generateSentenceOnly({
        apiKey: settingsStorage.getApiKey(),
        model: settingsStorage.getModel(),
      });
      setQuote({ id: `ai_${Date.now()}`, text: res.text, author: res.author, category: 'everyday' });
      setDirection('en_to_ja');
      setOriginal(res.text);
      setMine('');
      setOutcome(null);
    } catch (err) {
      if (err instanceof GeminiError) setError(t(`training.error.${err.kind}`));
      else if (err instanceof InvalidAiResponseError) setError(t('training.error.bad_response'));
      else setError(t('training.error.unknown'));
    } finally {
      setGenBusy(false);
    }
  };

  const runGenAndAnalyze = async () => {
    setGenBusy(true);
    setError(null);
    try {
      const res = await generateSentenceAndAnalyze({
        apiKey: settingsStorage.getApiKey(),
        model: settingsStorage.getModel(),
      });
      const sentence: Sentence = {
        id: `sent_${Date.now()}`,
        direction: 'en_to_ja',
        original: res.original,
        aiTranslation: res.result.aiTranslation,
        wordIds: [],
        createdAt: Date.now(),
      };
      await recordSentence(sentence);
      setQuote({ id: `ai_${Date.now()}`, text: res.original, author: 'AI', category: 'everyday' });
      setDirection('en_to_ja');
      setOriginal(res.original);
      setMine('');
      setOutcome({ result: res.result, sentence });
    } catch (err) {
      setOutcome(null);
      if (err instanceof GeminiError) setError(t(`training.error.${err.kind}`));
      else if (err instanceof InvalidAiResponseError) setError(t('training.error.bad_response'));
      else setError(t('training.error.unknown'));
    } finally {
      setGenBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex gap-2 text-sm">
        <button
          type="button"
          onClick={() => setMode('translate')}
          className={`rounded-full px-3.5 py-1 font-medium transition ${
            mode === 'translate' ? 'bg-[#1b2a41] text-white' : 'border border-[#ddd5c7] bg-[#fffdf8] text-slate-600'
          }`}
        >
          {t('training.modeTranslate')}
        </button>
        <button
          type="button"
          onClick={() => setMode('challenge')}
          className={`rounded-full px-3.5 py-1 font-medium transition ${
            mode === 'challenge' ? 'bg-[#1b2a41] text-white' : 'border border-[#ddd5c7] bg-[#fffdf8] text-slate-600'
          }`}
        >
          {t('training.modeChallenge')}
        </button>
      </div>
      {mode === 'challenge' ? (
        <WritingChallenge />
      ) : (
        <>
          <div className="rounded-xl border border-[#ddd5c7] bg-[#fffdf8] p-3.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1b2a41]">
                <Sparkles size={13} className="text-[#0d9488]" />
                {t('dailyQuote.title')}
                <span className="rounded-full bg-[#f1ece1] px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  {t(`dailyQuote.category.${quote.category}`)}
                </span>
                <span className="text-[10px] text-slate-400">
                  {t('dailyQuote.poolCount', { count: unusedPool.length })}
                </span>
              </span>
              <SpeakButton text={quote.text} />
            </div>
            <p className="mt-2 text-sm font-medium text-[#1b2a41]">"{quote.text}"</p>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">— {quote.author}</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuote(pickNextQuote(quote.id, activePool))}
                  className="inline-flex items-center gap-1 rounded border border-[#ddd5c7] bg-white px-2.5 py-1 text-xs text-slate-600 hover:border-[#0d9488]"
                >
                  <RefreshCw size={11} />
                  {t('dailyQuote.another')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDirection('en_to_ja');
                    setOriginal(quote.text);
                    setMine('');
                    setOutcome(null);
                    setError(null);
                  }}
                  className="rounded bg-[#0d9488] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#0f766e]"
                >
                  {t('dailyQuote.use')}
                </button>
              </div>
            </div>
            {!noKey && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#e5dfd3] pt-2.5">
                <button
                  type="button"
                  disabled={genBusy}
                  onClick={() => void runGenOnly()}
                  className="inline-flex items-center gap-1 rounded border border-[#1b2a41]/30 bg-white px-2.5 py-1 text-xs font-medium text-[#1b2a41] hover:border-[#1b2a41] disabled:opacity-40"
                >
                  <Wand2 size={11} />
                  {genBusy ? t('dailyQuote.generating') : t('dailyQuote.genOnly')}
                </button>
                <button
                  type="button"
                  disabled={genBusy}
                  onClick={() => void runGenAndAnalyze()}
                  className="inline-flex items-center gap-1 rounded bg-[#1b2a41] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2a3f5f] disabled:opacity-40"
                >
                  <Sparkles size={11} />
                  {genBusy ? t('dailyQuote.generating') : t('dailyQuote.genAndAnalyze')}
                </button>
              </div>
            )}
          </div>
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
        <AssistPanel direction={direction} text={original} />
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

      {outcome && result && (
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
          <ImportConfirm key={outcome.sentence.id} sentence={outcome.sentence} words={result.words} />
        </div>
      )}
        </>
      )}
    </section>
  );
}
