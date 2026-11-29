// Micro-efeitos sonoros sutis via Web Audio API (zero arquivos externos)

const SOUND_KEY = 'intelme_sound_enabled';
let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

export function isSoundEnabled() {
  if (typeof window === 'undefined') return true;
  const saved = window.localStorage.getItem(SOUND_KEY);
  return saved === null ? true : saved === 'true';
}

export function setSoundEnabled(enabled) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_KEY, String(Boolean(enabled)));
  } catch {
    // ignore storage errors
  }
}

function playTone({ freq = 440, duration = 0.12, type = 'sine', gain = 0.08, delay = 0 }) {
  if (!isSoundEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  vol.gain.setValueAtTime(0.0001, now);
  vol.gain.exponentialRampToValueAtTime(gain, now + 0.015);
  vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(vol);
  vol.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playFlip() {
  playTone({ freq: 520, duration: 0.055, type: 'triangle', gain: 0.045 });
}

export function playCorrect() {
  playTone({ freq: 587.33, duration: 0.11, type: 'sine', gain: 0.075, delay: 0 });
  playTone({ freq: 880, duration: 0.16, type: 'sine', gain: 0.08, delay: 0.08 });
}

export function playWrong() {
  playTone({ freq: 210, duration: 0.14, type: 'triangle', gain: 0.075, delay: 0 });
  playTone({ freq: 165, duration: 0.18, type: 'triangle', gain: 0.065, delay: 0.09 });
}

export function playCombo() {
  playTone({ freq: 523.25, duration: 0.09, type: 'sine', gain: 0.07, delay: 0 });
  playTone({ freq: 659.25, duration: 0.09, type: 'sine', gain: 0.07, delay: 0.06 });
  playTone({ freq: 783.99, duration: 0.15, type: 'sine', gain: 0.08, delay: 0.12 });
}

export function playFanfare() {
  playTone({ freq: 523.25, duration: 0.12, type: 'sine', gain: 0.075, delay: 0 });
  playTone({ freq: 659.25, duration: 0.12, type: 'sine', gain: 0.075, delay: 0.09 });
  playTone({ freq: 783.99, duration: 0.14, type: 'sine', gain: 0.08, delay: 0.18 });
  playTone({ freq: 1046.5, duration: 0.28, type: 'sine', gain: 0.09, delay: 0.27 });
}
