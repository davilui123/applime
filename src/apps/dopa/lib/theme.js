// Paleta e sons do Dopa — Estética Verde, Branco e Cinza Suave

export const DOPA = {
  bg: '#F3F6F4',
  surface: '#FFFFFF',
  surfaceSoft: '#F8FAF9',
  border: '#E4EBE7',
  borderStrong: '#CFDCD5',

  headerBg: 'linear-gradient(155deg, #2E9B5F 0%, #238650 60%, #1C7444 100%)',
  green: '#2E9B5F',
  greenDark: '#1E7A48',
  greenLime: '#65C43E',
  greenSoft: '#EAF7EF',
  greenBorder: '#B7E4C7',

  sky: '#3B82F6',
  violet: '#8B5CF6',
  amber: '#F59E0B',
  orange: '#F97316',
  rose: '#EC4899',

  text: '#132A22',
  textSecondary: '#3F554D',
  muted: '#6B7F77',
  hint: '#94A69F',
};

export const EFFORT_META = {
  2:  { label: '2 min',  color: '#16A34A', dark: '#15803D', bg: '#ECFDF3', border: '#BBF7D0' },
  5:  { label: '5 min',  color: '#D97706', dark: '#B45309', bg: '#FFFBEB', border: '#FDE68A' },
  10: { label: '10 min', color: '#EA580C', dark: '#C2410C', bg: '#FFF7ED', border: '#FED7AA' },
};

// Cores limpas e alegres para as fatias da roleta sobre fundo branco
export const WHEEL_SLICE_PALETTE = [
  '#2E9B5F', '#65C43E', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#14B8A6', '#F97316',
];

export const STARTER_PACKS = [
  {
    id: 'pessoal',
    title: 'Casa & Vida Pessoal',
    categoria: 'pessoal',
    accent: '#2E9B5F',
    bg: '#EAF7EF',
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
    accent: '#3B82F6',
    bg: '#EFF6FF',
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
    from { opacity: 0; transform: translateY(10px) scale(0.99); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes dopaPop {
    0% { transform: scale(0.9); }
    60% { transform: scale(1.03); }
    100% { transform: scale(1); }
  }
  @keyframes dopaFlyOut {
    0% { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
    50% { opacity: 0.9; transform: translateY(-68px) scale(0.86) rotate(-5deg); }
    100% { opacity: 0; transform: translateY(-185px) translateX(65px) scale(0.32) rotate(12deg); }
  }
  @keyframes dopaConfetti {
    0% { opacity: 1; transform: translate(0, 0) scale(1) rotate(0deg); }
    100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.5) rotate(var(--rot)); }
  }
  @keyframes dopaPointerBounce {
    0%, 100% { transform: translateX(-50%) rotate(0deg); }
    50% { transform: translateX(-50%) rotate(-12deg); }
  }
  @keyframes dopaPilePulse {
    0% { transform: scale(1); box-shadow: 0 0 0 rgba(46, 155, 95, 0); }
    45% { transform: scale(1.06); box-shadow: 0 0 20px rgba(46, 155, 95, 0.35); }
    100% { transform: scale(1); box-shadow: 0 0 0 rgba(46, 155, 95, 0); }
  }
`;
