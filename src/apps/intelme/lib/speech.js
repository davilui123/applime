// Síntese de voz nativa (Web Speech API) para Mandarim (zh-CN) — 100% gratuito

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakMandarin(text, { slow = false } = {}) {
  if (!isSpeechSupported() || !text) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = slow ? 0.62 : 0.95;
    utter.pitch = 1;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const zhVoice =
      voices.find((v) => v.lang === 'zh-CN') ||
      voices.find((v) => v.lang?.toLowerCase().startsWith('zh'));
    if (zhVoice) utter.voice = zhVoice;

    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
