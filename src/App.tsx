import { useEffect } from 'react';
import Header from './components/Header';
import BoardView from './features/board/BoardView';
import FocusView from './features/focus/FocusView';
import { useAppStore } from './stores/appStore';

export default function App() {
  const load = useAppStore((s) => s.load);
  const loaded = useAppStore((s) => s.loaded);
  const focusId = useAppStore((s) => s.focusId);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main>{loaded && (focusId ? <FocusView focusId={focusId} /> : <BoardView />)}</main>
    </div>
  );
}
