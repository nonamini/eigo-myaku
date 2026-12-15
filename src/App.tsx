import { useTranslation } from 'react-i18next';

export default function App() {
  const { t } = useTranslation();
  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <h1 className="text-2xl font-bold text-slate-800">{t('app.title')}</h1>
      <p className="text-slate-500">{t('app.tagline')}</p>
    </main>
  );
}
