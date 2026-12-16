import { useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Upload } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { InvalidBackupError } from '../../domain/backup';

export default function BackupSection() {
  const { t } = useTranslation();
  const exportBackup = useAppStore((s) => s.exportBackup);
  const importBackup = useAppStore((s) => s.importBackup);
  const importStarter = useAppStore((s) => s.importStarter);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const download = async () => {
    const text = await exportBackup();
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `eigo-myaku-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const res = await importBackup(await file.text());
      setIsError(false);
      setMessage(t('backup.imported', { nodes: res.nodes, edges: res.edges, sentences: res.sentences }));
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof InvalidBackupError || err instanceof SyntaxError ? t('backup.invalid') : t('training.error.unknown'));
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-slate-700">{t('backup.title')}</h3>
      <p className="text-xs text-slate-500">{t('backup.note')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void download()} className="inline-flex items-center gap-1 rounded bg-slate-800 px-3 py-1 text-sm text-white">
          <Download size={14} />
          {t('backup.export')}
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-1 text-sm text-slate-700">
          <Upload size={14} />
          {t('backup.import')}
        </button>
        <button type="button" onClick={() => void importStarter()} className="rounded border border-slate-300 px-3 py-1 text-sm text-slate-700">
          {t('board.importStarter')}
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e)} />
      </div>
      {message && <p role="status" className={`text-sm ${isError ? 'text-red-700' : 'text-emerald-700'}`}>{message}</p>}
    </div>
  );
}
