import { DEFAULT_MODEL } from '../ai/gemini';

const KEY = 'eigo-myaku.geminiApiKey';
const MODEL = 'eigo-myaku.geminiModel';
const LOCALE = 'eigo-myaku.locale';

export type Locale = 'ja' | 'en';

export const settingsStorage = {
  getApiKey: (): string => (typeof localStorage === 'undefined' ? '' : (localStorage.getItem(KEY) ?? '')),
  setApiKey: (v: string): void => {
    if (typeof localStorage === 'undefined') return;
    if (v.trim() === '') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, v.trim());
  },
  getModel: (): string => (typeof localStorage === 'undefined' ? DEFAULT_MODEL : (localStorage.getItem(MODEL) ?? DEFAULT_MODEL)),
  setModel: (v: string): void => {
    if (typeof localStorage === 'undefined') return;
    if (v.trim() === '' || v.trim() === DEFAULT_MODEL) localStorage.removeItem(MODEL);
    else localStorage.setItem(MODEL, v.trim());
  },
  getLocale: (): Locale => {
    if (typeof localStorage === 'undefined') return 'ja';
    return localStorage.getItem(LOCALE) === 'en' ? 'en' : 'ja';
  },
  setLocale: (v: Locale): void => {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LOCALE, v);
  },
};
