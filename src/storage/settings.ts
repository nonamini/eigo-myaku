import { DEFAULT_MODEL } from '../ai/gemini';

const KEY = 'eigo-myaku.geminiApiKey';
const MODEL = 'eigo-myaku.geminiModel';

export const settingsStorage = {
  getApiKey: (): string => localStorage.getItem(KEY) ?? '',
  setApiKey: (v: string): void => {
    if (v.trim() === '') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, v.trim());
  },
  getModel: (): string => localStorage.getItem(MODEL) ?? DEFAULT_MODEL,
  setModel: (v: string): void => {
    if (v.trim() === '' || v.trim() === DEFAULT_MODEL) localStorage.removeItem(MODEL);
    else localStorage.setItem(MODEL, v.trim());
  },
};
