import { useTranslation } from 'react-i18next';
import { X, Settings, HelpCircle } from 'lucide-react';
import { useAppStore, type GuideTopic } from '../stores/appStore';

export default function Header() {
  const { t } = useTranslation();
  const stats = useAppStore((s) => s.stats);
  const merge = useAppStore((s) => s.mergeNotice);
  const dismiss = useAppStore((s) => s.dismissMerge);
  const tab = useAppStore((s) => s.tab);
  const setTab = useAppStore((s) => s.setTab);
  const focusId = useAppStore((s) => s.focusId);
  const unfocus = useAppStore((s) => s.unfocus);
  const openGuide = useAppStore((s) => s.openGuide);

  const currentTopic = (): GuideTopic => {
    if (tab === 'board' && focusId) return 'focus';
    if (tab === 'training' || tab === 'board' || tab === 'thesaurus' || tab === 'settings') return tab;
    return 'board';
  };

  const tabClass = (active: boolean): string =>
    `px-3 py-2 text-sm ${active ? 'border-b-2 border-slate-800 font-semibold text-slate-800' : 'text-slate-500'}`;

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
      <nav className="mx-auto flex max-w-3xl items-center px-4">
        <button type="button" className={tabClass(tab === 'training')} onClick={() => setTab('training')}>
          {t('tabs.training')}
        </button>
        <button
          type="button"
          className={tabClass(tab === 'board')}
          onClick={() => {
            unfocus();
            setTab('board');
          }}
        >
          {t('tabs.board')}
        </button>
        <button type="button" className={tabClass(tab === 'thesaurus')} onClick={() => setTab('thesaurus')}>
          {t('tabs.thesaurus')}
        </button>
        <button type="button" className={tabClass(tab === 'history')} onClick={() => setTab('history')}>
          {t('tabs.history')}
        </button>
        <button
          type="button"
          className={`ml-auto ${tabClass(false)}`}
          onClick={() => openGuide(currentTopic())}
          aria-label={t('tabs.help')}
        >
          <HelpCircle size={16} />
        </button>
        <button
          type="button"
          className={tabClass(tab === 'settings')}
          onClick={() => setTab('settings')}
          aria-label={t('tabs.settings')}
        >
          <Settings size={16} />
        </button>
      </nav>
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
