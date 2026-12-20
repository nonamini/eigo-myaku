import { useEffect } from 'react';
import Header from './components/Header';
import BoardView from './features/board/BoardView';
import FocusView from './features/focus/FocusView';
import TrainingView from './features/training/TrainingView';
import SettingsView from './features/settings/SettingsView';
import ThesaurusView from './features/thesaurus/ThesaurusView';
import HistoryView from './features/history/HistoryView';
import GuideView from './features/guide/GuideView';
import { useAppStore } from './stores/appStore';

export default function App() {
  const load = useAppStore((s) => s.load);
  const loaded = useAppStore((s) => s.loaded);
  const focusId = useAppStore((s) => s.focusId);
  const tab = useAppStore((s) => s.tab);
  const guideTopic = useAppStore((s) => s.guideTopic);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="min-h-screen atlas-bg text-[#1b2a41]">
      <Header />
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
