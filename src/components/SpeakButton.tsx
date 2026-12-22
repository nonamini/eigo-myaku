import { Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { canSpeak, speakEnglish } from '../utils/speech';

export default function SpeakButton({ text }: { text: string }) {
  const { t } = useTranslation();
  if (!canSpeak() || text.trim() === '') return null;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speakEnglish(text);
      }}
      aria-label={t('speech.play', { text })}
      title={t('speech.play', { text })}
      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#ddd5c7] bg-[#fffdf8] text-slate-600 transition hover:border-[#0d9488] hover:text-[#0d9488]"
    >
      <Volume2 size={14} />
    </button>
  );
}
