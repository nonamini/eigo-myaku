import { useState, type FormEvent } from 'react';
import { ExternalLink, RefreshCw, Unlink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { gistStorage } from '../../storage/gistSync';
import { useAppStore } from '../../stores/appStore';

export default function GistSyncSection() {
  const { t } = useTranslation();
  const syncStatus = useAppStore((s) => s.syncStatus);
  const syncErrorKind = useAppStore((s) => s.syncErrorKind);
  const syncWithGist = useAppStore((s) => s.syncWithGist);

  const [token, setToken] = useState(gistStorage.getToken());
  const [gistId, setGistId] = useState(gistStorage.getGistId());

  const saveAndSync = async (e: FormEvent) => {
    e.preventDefault();
    gistStorage.setToken(token);
    await syncWithGist();
    setGistId(gistStorage.getGistId());
  };

  const disconnect = () => {
    gistStorage.clear();
    setToken('');
    setGistId('');
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-700">{t('gistSync.title')}</h3>
        {gistId && <span className="font-mono text-[11px] text-slate-400">Gist: {gistId.slice(0, 8)}...</span>}
      </div>
      <p className="text-xs text-slate-500">{t('gistSync.note')}</p>
      <a
        href="https://github.com/settings/tokens/new?scopes=gist&description=Eigo-myaku"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-xs text-[#0d9488] underline hover:text-[#0f766e]"
      >
        {t('gistSync.createToken')}
        <ExternalLink size={11} />
      </a>

      <form onSubmit={(e) => void saveAndSync(e)} className="space-y-2">
        <label className="block text-sm">
          <span className="text-slate-700">{t('gistSync.tokenLabel')}</span>
          <input
            type="password"
            autoComplete="off"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="ghp_..."
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={syncStatus === 'syncing' || token.trim() === ''}
            className="inline-flex items-center gap-1 rounded bg-[#1b2a41] px-3 py-1 text-xs font-medium text-white disabled:opacity-40"
          >
            <RefreshCw size={12} className={syncStatus === 'syncing' ? 'animate-spin' : ''} />
            {syncStatus === 'syncing' ? t('gistSync.syncing') : t('gistSync.saveAndSync')}
          </button>
          {gistStorage.getToken() !== '' && (
            <button
              type="button"
              onClick={disconnect}
              className="inline-flex items-center gap-1 rounded border border-red-200 px-3 py-1 text-xs text-red-700"
            >
              <Unlink size={12} />
              {t('gistSync.disconnect')}
            </button>
          )}
        </div>
      </form>

      {syncStatus === 'ok' && <p role="status" className="text-xs text-emerald-700">{t('gistSync.synced')}</p>}
      {syncStatus === 'error' && syncErrorKind && (
        <p role="alert" className="text-xs text-red-700">{t(`gistSync.error.${syncErrorKind}`)}</p>
      )}
    </div>
  );
}
