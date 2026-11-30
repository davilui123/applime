// Paleta oficial do Treinuu — Vermelho, Preto e Cinza Metálico

export const TR = {
  bg: '#09090C',
  bgGradient: 'radial-gradient(120% 60% at 50% -10%, rgba(220, 38, 38, 0.24) 0%, rgba(39, 39, 42, 0.25) 45%, #09090C 82%)',
  surface: '#121318',
  surfaceMetal: 'linear-gradient(145deg, #1D1F26 0%, #121318 100%)',
  elevated: '#1C1E26',
  border: '#272A34',
  borderMetal: 'rgba(212, 212, 216, 0.16)',

  red: '#E11D48',
  redBright: '#EF4444',
  redDark: '#991B1B',
  redGlow: 'rgba(239, 68, 68, 0.28)',
  redSoft: 'rgba(239, 68, 68, 0.14)',

  silver: '#D4D4D8',
  steel: '#A1A1AA',
  muted: '#71717A',
  text: '#FAFAFA',

  water: '#38BDF8',
  waterSoft: 'rgba(56, 189, 248, 0.14)',
  emerald: '#10B981',
  amber: '#F59E0B',
};

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatTime(secs) {
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// ── MICRO-SONS DE TREINO, ALONGAMENTO E ÁGUA (Web Audio API) ────────────────
let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function tone({ freq = 520, duration = 0.09, type = 'sine', gain = 0.06, delay = 0 }) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  vol.gain.setValueAtTime(0.0001, now);
  vol.gain.exponentialRampToValueAtTime(gain, now + 0.01);
  vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(vol);
  vol.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSetDone() {
  tone({ freq: 523.25, duration: 0.09, type: 'triangle', gain: 0.07, delay: 0 });
  tone({ freq: 783.99, duration: 0.14, type: 'triangle', gain: 0.08, delay: 0.08 });
}

export function playRestEnd() {
  tone({ freq: 660, duration: 0.08, type: 'sine', gain: 0.07, delay: 0 });
  tone({ freq: 660, duration: 0.08, type: 'sine', gain: 0.07, delay: 0.12 });
  tone({ freq: 880, duration: 0.18, type: 'sine', gain: 0.085, delay: 0.24 });
}

export function playWaterDrop() {
  tone({ freq: 540, duration: 0.06, type: 'sine', gain: 0.05, delay: 0 });
  tone({ freq: 820, duration: 0.08, type: 'sine', gain: 0.055, delay: 0.045 });
}

export function playStretchSwitch() {
  tone({ freq: 440, duration: 0.14, type: 'sine', gain: 0.065, delay: 0 });
  tone({ freq: 659.25, duration: 0.22, type: 'sine', gain: 0.07, delay: 0.1 });
}

export const TREINUU_CSS = `
  @keyframes trFadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes trPulseRed {
    0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.35); }
    50% { box-shadow: 0 0 22px 2px rgba(239, 68, 68, 0.55); }
  }
  * { box-sizing: border-box; }
`;
