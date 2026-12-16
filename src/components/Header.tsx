import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { useAppStore } from '../stores/appStore';

export default function Header() {
  const { t } = useTranslation();
  const stats = useAppStore((s) => s.stats);
  const merge = useAppStore((s) => s.mergeNotice);
  const dismiss = useAppStore((s) => s.dismissMerge);

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('app.title')}</h1>
          <p className="text-xs text-slate-500">{t('app.tagline')}</p>
        </div>
        <dl className="flex gap-4 text-center text-xs text-slate-500">
          <div>
            <dt>{t('status.unlocked')}</dt>
            <dd className="text-lg font-semibold text-slate-800">{stats.unlockedCount}</dd>
          </div>
          <div>
            <dt>{t('status.islands')}</dt>
            <dd className="text-lg font-semibold text-slate-800">{stats.islandCount}</dd>
          </div>
          <div>
            <dt>{t('status.continent')}</dt>
            <dd className="text-lg font-semibold text-slate-800">{stats.largestContinent}</dd>
          </div>
        </dl>
      </div>
      {merge && (
        <div role="status" className="flex items-center justify-between bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          <span>{t('merge.notice', { before: merge.before, after: merge.after })}</span>
          <button type="button" onClick={dismiss} aria-label={t('merge.close')}>
            <X size={16} />
          </button>
        </div>
      )}
    </header>
  );
}
