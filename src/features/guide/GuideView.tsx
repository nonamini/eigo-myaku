import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore, type GuideTopic } from '../../stores/appStore';

const TOPICS: readonly GuideTopic[] = ['training', 'board', 'focus', 'thesaurus', 'settings'];

export default function GuideView({ topic }: { topic: GuideTopic }) {
  const { t } = useTranslation();
  const openGuide = useAppStore((s) => s.openGuide);
  const closeGuide = useAppStore((s) => s.closeGuide);

  return (
    <section className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={closeGuide}
          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={14} />
          {t('guide.back')}
        </button>
        <div className="flex flex-wrap gap-1">
          {TOPICS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => openGuide(item)}
              className={`rounded px-2 py-1 text-xs ${item === topic ? 'bg-slate-800 text-white' : 'bg-slate-200 text-slate-700'}`}
            >
              {t(`guide.topics.${item}.title`)}
            </button>
          ))}
        </div>
      </div>

      <article className="space-y-2 rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-bold text-slate-800">{t(`guide.topics.${topic}.title`)}</h2>
        <p className="text-sm leading-relaxed text-slate-600">{t(`guide.topics.${topic}.body`)}</p>
        <p className="rounded bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">{t(`guide.topics.${topic}.tip`)}</p>
      </article>
    </section>
  );
}
