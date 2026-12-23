import { useState, type FormEvent } from 'react';
import { Copy, Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { settingsStorage } from '../../storage/settings';
import { DEFAULT_MODEL } from '../../ai/gemini';
import BackupSection from './BackupSection';
import GistSyncSection from './GistSyncSection';
import PairingSection from './PairingSection';
import QuotePackSection from './QuotePackSection';
import AboutSection from './AboutSection';

export default function SettingsView() {
  const { t, i18n } = useTranslation();
  const [key, setKey] = useState(settingsStorage.getApiKey());
  const [showKey, setShowKey] = useState(false);
  const [keyCopied, setKeyCopied] = useState(false);
  const [model, setModel] = useState(settingsStorage.getModel());
  const [locale, setLocale] = useState<'ja' | 'en'>(settingsStorage.getLocale());
  const [saved, setSaved] = useState(false);

  const copyKey = async () => {
    if (key.trim() === '') return;
    await navigator.clipboard.writeText(key.trim());
    setKeyCopied(true);
  };

  const changeLocale = (next: 'ja' | 'en') => {
    setLocale(next);
    settingsStorage.setLocale(next);
    void i18n.changeLanguage(next);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    settingsStorage.setApiKey(key);
    settingsStorage.setModel(model);
    setSaved(true);
  };

  return (
    <section className="mx-auto max-w-xl space-y-4 p-4">
      <h2 className="text-lg font-semibold text-slate-800">{t('settings.title')}</h2>
      <form onSubmit={submit} className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <label className="block text-sm">
          <span className="text-slate-700">{t('settings.apiKey')}</span>
          <div className="mt-1 flex gap-1.5">
            <input
              type={showKey ? 'text' : 'password'}
              autoComplete="off"
              value={key}
              onChange={(e) => {
                setKey(e.target.value);
                setSaved(false);
                setKeyCopied(false);
              }}
              className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              aria-label={showKey ? t('settings.hide') : t('settings.show')}
              className="rounded border border-slate-300 px-2 text-slate-600 hover:bg-slate-50"
            >
              {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
            <button
              type="button"
              disabled={key.trim() === ''}
              onClick={() => void copyKey()}
              aria-label={t('settings.copy')}
              className="rounded border border-slate-300 px-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <Copy size={15} />
            </button>
          </div>
        </label>
        {keyCopied && <p className="text-xs text-emerald-700">{t('settings.copied')}</p>}
        <p className="text-xs text-slate-500">{t('settings.apiKeyNote')}</p>
        <label className="block text-sm">
          <span className="text-slate-700">{t('settings.model')}</span>
          <input
            value={model}
            placeholder={DEFAULT_MODEL}
            onChange={(e) => {
              setModel(e.target.value);
              setSaved(false);
            }}
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
          />
        </label>
        <div className="flex items-center gap-3">
          <button type="submit" className="rounded bg-slate-800 px-3 py-1 text-sm text-white">
            {t('settings.save')}
          </button>
          {saved && <span className="text-sm text-emerald-700">{t('settings.saved')}</span>}
        </div>
      </form>
      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4">
        <span className="text-sm font-medium text-slate-700">{t('settings.language')}</span>
        <div className="flex gap-1.5">
          {(['ja', 'en'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => changeLocale(lang)}
              className={`rounded px-3 py-1 text-xs font-medium ${
                locale === lang ? 'bg-[#1b2a41] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t(lang === 'ja' ? 'settings.langJa' : 'settings.langEn')}
            </button>
          ))}
        </div>
      </div>
      <BackupSection />
      <GistSyncSection />
      <PairingSection />
      <QuotePackSection />
      <AboutSection />
    </section>
  );
}
