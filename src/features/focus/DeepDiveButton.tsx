import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pickaxe } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { GeminiError } from '../../ai/gemini';
import { InvalidAiResponseError } from '../../ai/schemas';

export default function DeepDiveButton({ id }: { id: string }) {
  const { t } = useTranslation();
  const deepDive = useAppStore((s) => s.deepDive);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await deepDive(id);
    } catch (err) {
      if (err instanceof GeminiError) setError(t(`training.error.${err.kind}`));
      else if (err instanceof InvalidAiResponseError) setError(t('training.error.bad_response'));
      else setError(t('training.error.unknown'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3">
      <button
        type="button"
        disabled={busy}
        onClick={() => void run()}
        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-40"
      >
        <Pickaxe size={14} />
        {busy ? t('focus.digging') : t('focus.dig')}
      </button>
      {error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
