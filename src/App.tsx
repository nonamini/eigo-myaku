import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import Header from './components/Header';
import QuickSearchModal from './components/QuickSearchModal';
import BoardView from './features/board/BoardView';
import FocusView from './features/focus/FocusView';
import TrainingView from './features/training/TrainingView';
import SettingsView from './features/settings/SettingsView';
import ThesaurusView from './features/thesaurus/ThesaurusView';
import HistoryView from './features/history/HistoryView';
import GuideView from './features/guide/GuideView';
import { useAppStore } from './stores/appStore';
import { applyPairingFromUrl } from './storage/pairing';

export default function App() {
  const { t } = useTranslation();
  const load = useAppStore((s) => s.load);
  const loaded = useAppStore((s) => s.loaded);
  const focusId = useAppStore((s) => s.focusId);
  const tab = useAppStore((s) => s.tab);
  const guideTopic = useAppStore((s) => s.guideTopic);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [pairedNotice, setPairedNotice] = useState(false);

  useEffect(() => {
    if (applyPairingFromUrl()) setPairedNotice(true);
    void load();
  }, [load]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setQuickSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen atlas-bg text-[#1b2a41]">
      <Header onOpenSearch={() => setQuickSearchOpen(true)} />
      {pairedNotice && (
        <div role="status" className="flex items-center justify-between border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-900">
          <span>{t('pairing.importedNotice')}</span>
          <button type="button" onClick={() => setPairedNotice(false)} aria-label={t('merge.close')}>
            <X size={14} />
          </button>
        </div>
      )}
      {quickSearchOpen && <QuickSearchModal onClose={() => setQuickSearchOpen(false)} />}
      <main>
        {loaded && guideTopic && <GuideView topic={guideTopic} />}
        {loaded && !guideTopic && tab === 'training' && <TrainingView />}
        {loaded && !guideTopic && tab === 'settings' && <SettingsView />}
        {loaded && !guideTopic && tab === 'thesaurus' && <ThesaurusView />}
        {loaded && !guideTopic && tab === 'history' && <HistoryView />}
        {loaded && !guideTopic && tab === 'board' && (focusId ? <FocusView focusId={focusId} /> : <BoardView />)}
      </main>
    </div>
  );
}
