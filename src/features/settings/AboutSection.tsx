import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const CREDITS = [
  { name: 'React / React DOM', license: 'MIT' },
  { name: 'Vite', license: 'MIT' },
  { name: 'Tailwind CSS', license: 'MIT' },
  { name: 'Zustand', license: 'MIT' },
  { name: 'Dexie.js', license: 'Apache-2.0' },
  { name: 'i18next / react-i18next', license: 'MIT' },
  { name: 'Lucide Icons', license: 'ISC' },
  { name: 'compromise', license: 'MIT' },
] as const;

export default function AboutSection() {
  const { t } = useTranslation();

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-slate-700">{t('about.title')}</h3>
      <p className="text-xs leading-relaxed text-slate-600">{t('about.summary')}</p>
      <p className="text-xs leading-relaxed text-slate-500">{t('about.privacy')}</p>
      <div className="flex flex-wrap gap-3 text-xs">
        <a
          href="./about/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-slate-700 underline hover:text-slate-900"
        >
          {t('about.landing')}
          <ExternalLink size={12} />
        </a>
        <a
          href="https://github.com/nonamini/eigo-myaku"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-slate-700 underline hover:text-slate-900"
        >
          {t('about.repo')}
          <ExternalLink size={12} />
        </a>
      </div>
      <div>
        <h4 className="text-xs font-semibold text-slate-600">{t('about.credits')}</h4>
        <ul className="mt-1 grid grid-cols-2 gap-1 text-xs text-slate-500">
          {CREDITS.map((c) => (
            <li key={c.name}>
              {c.name} ({c.license})
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
