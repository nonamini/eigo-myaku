import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../stores/appStore';
import SpeakButton from '../../components/SpeakButton';

export default function HistoryView() {
  const { t } = useTranslation();
  const sentences = useAppStore((s) => s.sentences);
  const nodes = useAppStore((s) => s.nodes);
  const focus = useAppStore((s) => s.focus);

  if (sentences.length === 0) {
    return <p className="mx-auto max-w-3xl p-4 text-sm text-slate-500">{t('history.empty')}</p>;
  }

  return (
    <ul className="mx-auto max-w-3xl space-y-3 p-4">
      {sentences.map((s) => (
        <li key={s.id} className="space-y-1 rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex justify-between text-xs text-slate-400">
            <span>{t(`training.direction.${s.direction}`)}</span>
            <time dateTime={new Date(s.createdAt).toISOString()}>{new Date(s.createdAt).toLocaleString()}</time>
          </div>
          <div className="flex items-start justify-between gap-2">
            <p className="text-slate-800">{s.original}</p>
            <SpeakButton text={s.direction === 'en_to_ja' ? s.original : s.aiTranslation} />
          </div>
          {s.userTranslation && (
            <p className="text-sm text-slate-600">
              <span className="text-xs text-slate-400">{t('history.mine')}: </span>
              {s.userTranslation}
            </p>
          )}
          <p className="text-sm text-slate-600">
            <span className="text-xs text-slate-400">{t('history.ai')}: </span>
            {s.aiTranslation}
          </p>
          {s.meaningVerdict && (
            <p className="text-xs text-slate-500">
              {t('training.verdictTitle')}: {t(`training.verdict.${s.meaningVerdict}`)}
              {s.upgradeSuggestion ? ` / ${s.upgradeSuggestion}` : ''}
            </p>
          )}
          {s.wordIds.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {s.wordIds.map((id) => {
                const n = nodes.find((x) => x.id === id);
                if (n?.type !== 'word' && n?.type !== 'phrasal_verb') return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => focus(id)}
                    className="rounded border border-slate-300 px-2 py-0.5 text-xs text-slate-700 hover:border-slate-500"
                  >
                    {n.lemma}
                  </button>
                );
              })}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
