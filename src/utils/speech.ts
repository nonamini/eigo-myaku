export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function speakEnglish(text: string): void {
  if (!canSpeak()) return;
  const trimmed = text.trim();
  if (trimmed === '') return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = 'en-US';
  window.speechSynthesis.speak(utterance);
}
