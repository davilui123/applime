// Design System moderno do IntelMe — Dark translúcido com profundidade (sem aspecto fosco)

export const THEME = {
  bg: '#090D16',
  bgGradient: 'radial-gradient(120% 80% at 50% -10%, rgba(99, 102, 241, 0.18) 0%, rgba(16, 185, 129, 0.06) 42%, #090D16 78%)',
  surface: 'rgba(17, 24, 39, 0.72)',
  surfaceSolid: '#111827',
  surfaceElevated: 'rgba(30, 41, 59, 0.65)',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',

  indigo: '#818CF8',
  indigoSolid: '#6366F1',
  emerald: '#34D399',
  emeraldSolid: '#10B981',
  emeraldDim: 'rgba(16, 185, 129, 0.14)',
  amber: '#FBBF24',
  amberDim: 'rgba(251, 191, 36, 0.14)',
  rose: '#FB7185',
  roseDim: 'rgba(251, 113, 133, 0.14)',
  sky: '#38BDF8',
  skyDim: 'rgba(56, 189, 248, 0.14)',
  pink: '#F472B6',

  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  muted: '#94A3B8',
  hint: '#64748B',
};

export const LEAGUES = [
  { level: 1, name: 'Rookie',           color: '#94A3B8', glow: 'rgba(148,163,184,0.25)', targetXp: 150 },
  { level: 2, name: 'Freshman',         color: '#38BDF8', glow: 'rgba(56,189,248,0.25)',  targetXp: 250 },
  { level: 3, name: 'Scholar',          color: '#34D399', glow: 'rgba(52,211,153,0.25)',  targetXp: 380 },
  { level: 4, name: "Dean's List",      color: '#818CF8', glow: 'rgba(129,140,248,0.28)', targetXp: 520 },
  { level: 5, name: 'Honors',           color: '#C084FC', glow: 'rgba(192,132,252,0.28)', targetXp: 700 },
  { level: 6, name: 'Magna Cum Laude',  color: '#FBBF24', glow: 'rgba(251,191,36,0.28)',  targetXp: 900 },
  { level: 7, name: 'Ivy League',       color: '#F472B6', glow: 'rgba(244,114,182,0.32)', targetXp: 1200 },
];

export function getLeagueInfo(level = 1) {
  return LEAGUES.find((l) => l.level === level) || LEAGUES[0];
}

// Gera um ranking semanal determinístico e calibrado para a divisão atual
export function buildWeeklyLeaderboard(perfil, userName = 'Você') {
  const league = getLeagueInfo(perfil?.liga_nivel || 1);
  const base = league.targetXp;
  const userXp = perfil?.xp_semana || 0;

  const rivals = [
    { id: 'r1', name: 'Marina S.',  xp: Math.round(base * 1.18) },
    { id: 'r2', name: 'Lucas M.',   xp: Math.round(base * 0.96) },
    { id: 'r3', name: 'Camila R.',  xp: Math.round(base * 0.82) },
    { id: 'r4', name: 'Rafael T.',  xp: Math.round(base * 0.64) },
    { id: 'r5', name: 'Beatriz L.', xp: Math.round(base * 0.45) },
    { id: 'r6', name: 'Gabriel P.', xp: Math.round(base * 0.28) },
    { id: 'r7', name: 'Juliana C.', xp: Math.round(base * 0.14) },
  ];

  const rows = [
    ...rivals,
    { id: 'me', name: userName, xp: userXp, isMe: true },
  ].sort((a, b) => b.xp - a.xp);

  return rows.map((row, idx) => ({
    ...row,
    rank: idx + 1,
    zone: idx < 3 ? 'promo' : idx >= rows.length - 2 ? 'relegation' : 'safe',
  }));
}

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function shiftIso(iso, deltaDays) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function computeRealStreak(atividadesDiarias = []) {
  const metSet = new Set(atividadesDiarias.filter((a) => a.meta_batida).map((a) => a.data));
  const today = todayIso();
  let cursor = metSet.has(today) ? today : shiftIso(today, -1);
  if (!metSet.has(cursor)) return 0;
  let streak = 0;
  while (metSet.has(cursor)) {
    streak += 1;
    cursor = shiftIso(cursor, -1);
  }
  return streak;
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  const now = new Date();
  const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export function formatTimer(totalSeconds = 0) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const INTELME_CSS = `
  @keyframes intelmeFadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes intelmeShake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-6px); }
    40% { transform: translateX(6px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
  }
  @keyframes intelmePop {
    0% { transform: scale(0.94); }
    55% { transform: scale(1.03); }
    100% { transform: scale(1); }
  }
  @keyframes intelmePulseRing {
    0% { box-shadow: 0 0 0 0 rgba(129, 140, 248, 0.45); }
    70% { box-shadow: 0 0 0 12px rgba(129, 140, 248, 0); }
    100% { box-shadow: 0 0 0 0 rgba(129, 140, 248, 0); }
  }
  .intelme-card-3d {
    perspective: 1200px;
  }
  .intelme-card-inner {
    position: relative;
    width: 100%;
    transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
    transform-style: preserve-3d;
  }
  .intelme-card-inner.flipped {
    transform: rotateY(180deg);
  }
  .intelme-card-face {
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }
  .intelme-card-back {
    transform: rotateY(180deg);
  }
  .intelme-hide-scroll::-webkit-scrollbar {
    display: none;
  }
`;
