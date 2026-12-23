import { useRef, useState, type ChangeEvent } from 'react';
import { Copy, Trash2, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  addCustomQuotes,
  clearCustomQuotes,
  InvalidQuotePackError,
  loadCustomQuotes,
  parseCustomQuotesJson,
  QUOTE_PACK_PROMPT,
} from '../../storage/customQuotes';

export default function QuotePackSection() {
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);
  const [count, setCount] = useState(() => loadCustomQuotes().length);
  const [pasteText, setPasteText] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const importRaw = (raw: string, clearPaste: boolean) => {
    try {
      const items = parseCustomQuotesJson(raw);
      const res = addCustomQuotes(items);
      setCount(res.total);
      if (clearPaste) setPasteText('');
      setIsError(false);
      setMessage(t('quotePack.imported', { added: res.added, total: res.total }));
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof InvalidQuotePackError ? t('quotePack.invalid') : t('training.error.unknown'));
    }
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(QUOTE_PACK_PROMPT);
      setIsError(false);
      setMessage(t('quotePack.copied'));
    } catch {
      setIsError(true);
      setMessage(t('quotePack.copyFailed'));
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    importRaw(await file.text(), false);
  };

  const clear = () => {
    clearCustomQuotes();
    setCount(0);
    setIsError(false);
    setMessage(t('quotePack.cleared'));
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-700">{t('quotePack.title')}</h3>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
          {t('quotePack.count', { count })}
        </span>
      </div>
      <p className="text-xs text-slate-500">{t('quotePack.note')}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void copyPrompt()}
          className="inline-flex items-center gap-1 rounded bg-[#1b2a41] px-3 py-1 text-xs font-medium text-white"
        >
          <Copy size={13} />
          {t('quotePack.copyPrompt')}
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-1 text-xs text-slate-700"
        >
          <Upload size={13} />
          {t('quotePack.import')}
        </button>
        {count > 0 && (
          <button
            type="button"
            onClick={clear}
            className="inline-flex items-center gap-1 rounded border border-red-200 px-3 py-1 text-xs text-red-700"
          >
            <Trash2 size={13} />
            {t('quotePack.clear')}
          </button>
        )}
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e)} />
      </div>
      <div className="space-y-1.5">
        <textarea
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          rows={3}
          placeholder={t('quotePack.pastePlaceholder')}
          className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
        />
        <button
          type="button"
          disabled={pasteText.trim() === ''}
          onClick={() => importRaw(pasteText, true)}
          className="rounded border border-slate-300 px-3 py-1 text-xs text-slate-700 disabled:opacity-40"
        >
          {t('quotePack.importPaste')}
        </button>
      </div>
      {message && <p role="status" className={`text-xs ${isError ? 'text-red-700' : 'text-emerald-700'}`}>{message}</p>}
    </div>
  );
}
