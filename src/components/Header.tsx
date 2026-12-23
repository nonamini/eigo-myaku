import { useTranslation } from 'react-i18next';
import { BookOpen, Compass, HelpCircle, MapPin, Mountain, RefreshCw, Search, Settings, Sparkles, X } from 'lucide-react';
import { useAppStore, type GuideTopic } from '../stores/appStore';
import { gistStorage } from '../storage/gistSync';

export default function Header({ onOpenSearch }: { onOpenSearch: () => void }) {
  const { t } = useTranslation();
  const stats = useAppStore((s) => s.stats);
  const merge = useAppStore((s) => s.mergeNotice);
  const dismiss = useAppStore((s) => s.dismissMerge);
  const tab = useAppStore((s) => s.tab);
  const setTab = useAppStore((s) => s.setTab);
  const focusId = useAppStore((s) => s.focusId);
  const unfocus = useAppStore((s) => s.unfocus);
  const openGuide = useAppStore((s) => s.openGuide);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const syncWithGist = useAppStore((s) => s.syncWithGist);
  const hasGistToken = gistStorage.getToken() !== '';

  const currentTopic = (): GuideTopic => {
    if (tab === 'board' && focusId) return 'focus';
    if (tab === 'training' || tab === 'board' || tab === 'thesaurus' || tab === 'settings') return tab;
    return 'board';
  };

  const tabClass = (active: boolean): string =>
    `px-3 py-2 text-sm transition-colors ${
      active
        ? 'border-b-2 border-[#0d9488] font-semibold text-[#1b2a41]'
        : 'text-slate-500 hover:text-[#1b2a41]'
    }`;

  return (
    <header className="shadow-sm">
      <div className="bg-[#1b2a41] text-[#f7f4ec]">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0d9488]/20 text-[#38bdf8]">
              <Compass size={18} />
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-wide">{t('app.title')}</h1>
              <p className="text-xs text-slate-300">{t('app.tagline')}</p>
            </div>
          </div>
          <dl className="flex gap-2 text-center text-[11px]">
            <div className="rounded-lg bg-white/10 px-2.5 py-1">
              <dt className="flex items-center justify-center gap-1 text-slate-300">
                <BookOpen size={11} />
                {t('status.unlocked')}
              </dt>
              <dd className="text-base font-bold text-white">{stats.unlockedCount}</dd>
            </div>
            <div className="rounded-lg bg-white/10 px-2.5 py-1">
              <dt className="flex items-center justify-center gap-1 text-slate-300">
                <MapPin size={11} />
                {t('status.islands')}
              </dt>
              <dd className="text-base font-bold text-amber-300">{stats.islandCount}</dd>
            </div>
            <div className="rounded-lg bg-white/10 px-2.5 py-1">
              <dt className="flex items-center justify-center gap-1 text-slate-300">
                <Mountain size={11} />
                {t('status.continent')}
              </dt>
              <dd className="text-base font-bold text-teal-300">{stats.largestContinent}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="border-b border-[#e5dfd3] bg-[#fffdf8]">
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
          {hasGistToken && (
            <button
              type="button"
              disabled={syncStatus === 'syncing'}
              onClick={() => void syncWithGist()}
              aria-label={t('gistSync.syncNow')}
              title={t('gistSync.syncNow')}
              className={`ml-auto ${tabClass(false)} disabled:opacity-40`}
            >
              <RefreshCw size={15} className={syncStatus === 'syncing' ? 'animate-spin text-[#0d9488]' : ''} />
            </button>
          )}
          <button
            type="button"
            className={`${hasGistToken ? '' : 'ml-auto '}${tabClass(false)}`}
            onClick={onOpenSearch}
            aria-label={t('quickSearch.open')}
          >
            <Search size={16} />
          </button>
          <button
            type="button"
            className={tabClass(false)}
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
      </div>

      {merge && (
        <div
          role="status"
          className="animate-notice flex items-center justify-between border-b border-amber-200 bg-gradient-to-r from-emerald-50 to-amber-50 px-4 py-2 text-sm text-emerald-900"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Sparkles size={15} className="text-amber-600" />
            {t('merge.notice', { before: merge.before, after: merge.after })}
          </span>
          <button type="button" onClick={dismiss} aria-label={t('merge.close')} className="text-emerald-700 hover:text-emerald-950">
            <X size={16} />
          </button>
        </div>
      )}
    </header>
  );
}
