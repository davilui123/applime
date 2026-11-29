// Paleta e sons do Dopa — Dopamina Visual + Roleta Numérica

export const DOPA = {
  bg: '#090B14',
  bgGradient: 'radial-gradient(120% 75% at 50% -12%, rgba(236, 72, 153, 0.22) 0%, rgba(139, 92, 246, 0.14) 38%, #090B14 78%)',
  surface: 'rgba(17, 22, 38, 0.78)',
  surfaceSolid: '#111626',
  border: 'rgba(255, 255, 255, 0.09)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',

  pink: '#EC4899',
  magenta: '#F43F5E',
  violet: '#8B5CF6',
  emerald: '#10B981',
  amber: '#F59E0B',
  orange: '#F97316',
  sky: '#38BDF8',

  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  muted: '#94A3B8',
  hint: '#64748B',
};

export const EFFORT_META = {
  2:  { label: '2 min',  color: '#10B981', dark: '#059669', bg: 'rgba(16, 185, 129, 0.16)',  border: 'rgba(16, 185, 129, 0.4)' },
  5:  { label: '5 min',  color: '#F59E0B', dark: '#D97706', bg: 'rgba(245, 158, 11, 0.16)',  border: 'rgba(245, 158, 11, 0.4)' },
  10: { label: '10 min', color: '#F97316', dark: '#EA580C', bg: 'rgba(249, 115, 22, 0.16)',  border: 'rgba(249, 115, 22, 0.4)' },
};

export const WHEEL_SLICE_PALETTE = [
  '#EC4899', '#8B5CF6', '#38BDF8', '#10B981', '#F59E0B', '#F97316', '#6366F1', '#14B8A6',
];

export const STARTER_PACKS = [
  {
    id: 'pessoal',
    title: 'Casa & Vida Pessoal',
    categoria: 'pessoal',
    accent: '#EC4899',
    items: [
      { titulo: 'Arrumar a cama ou mesa agora', minutos: 2 },
      { titulo: 'Beber um copão de água e alongar', minutos: 2 },
      { titulo: 'Esvaziar a lixeira e tirar copos do quarto', minutos: 5 },
      { titulo: 'Dobrar e guardar roupas soltas', minutos: 5 },
      { titulo: 'Organizar 1 gaveta bagunçada', minutos: 10 },
      { titulo: 'Limpar a tela do celular e do notebook', minutos: 2 },
    ],
  },
  {
    id: 'trabalho',
    title: 'Trabalho & Foco',
    categoria: 'trabalho',
    accent: '#38BDF8',
    items: [
      { titulo: 'Responder aquela mensagem que estou adiando', minutos: 2 },
      { titulo: 'Fechar abas inúteis e limpar a área de trabalho', minutos: 5 },
      { titulo: 'Apagar 15 e-mails velhos da caixa de entrada', minutos: 5 },
      { titulo: 'Anotar as 3 prioridades de amanhã', minutos: 5 },
      { titulo: 'Resolver 1 pendência chata de boleto/cadastro', minutos: 10 },
      { titulo: 'Fazer backup rápido de arquivos importantes', minutos: 5 },
    ],
  },
];

// ── MICRO-SONS DA ROLETA E CONQUISTA (Web Audio API) ─────────────────────────
let dopaCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!dopaCtx) dopaCtx = new Ctx();
  if (dopaCtx.state === 'suspended') dopaCtx.resume().catch(() => {});
  return dopaCtx;
}

function tone({ freq = 500, duration = 0.08, type = 'sine', gain = 0.06, delay = 0 }) {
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

export function playWheelTick(pitchOffset = 0) {
  tone({ freq: 620 + pitchOffset, duration: 0.032, type: 'triangle', gain: 0.05 });
}

export function playWheelLand() {
  tone({ freq: 523.25, duration: 0.11, type: 'sine', gain: 0.08, delay: 0 });
  tone({ freq: 783.99, duration: 0.16, type: 'sine', gain: 0.085, delay: 0.09 });
  tone({ freq: 1046.5, duration: 0.22, type: 'sine', gain: 0.09, delay: 0.18 });
}

export function playTaskVictory() {
  tone({ freq: 587.33, duration: 0.1, type: 'sine', gain: 0.08, delay: 0 });
  tone({ freq: 739.99, duration: 0.1, type: 'sine', gain: 0.08, delay: 0.08 });
  tone({ freq: 880.0, duration: 0.12, type: 'sine', gain: 0.085, delay: 0.16 });
  tone({ freq: 1174.66, duration: 0.3, type: 'sine', gain: 0.095, delay: 0.24 });
}

export function playReturnTick() {
  tone({ freq: 380, duration: 0.09, type: 'sine', gain: 0.05, delay: 0 });
  tone({ freq: 300, duration: 0.1, type: 'sine', gain: 0.045, delay: 0.06 });
}

export const DOPA_CSS = `
  @keyframes dopaFadeUp {
    from { opacity: 0; transform: translateY(12px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes dopaPop {
    0% { transform: scale(0.88); }
    60% { transform: scale(1.04); }
    100% { transform: scale(1); }
  }
  @keyframes dopaFlyOut {
    0% { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
    50% { opacity: 0.9; transform: translateY(-70px) scale(0.86) rotate(-6deg); }
    100% { opacity: 0; transform: translateY(-190px) translateX(70px) scale(0.32) rotate(14deg); }
  }
  @keyframes dopaConfetti {
    0% { opacity: 1; transform: translate(0, 0) scale(1) rotate(0deg); }
    100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.5) rotate(var(--rot)); }
  }
  @keyframes dopaPointerBounce {
    0%, 100% { transform: translateX(-50%) rotate(0deg); }
    50% { transform: translateX(-50%) rotate(-12deg); }
  }
`;
