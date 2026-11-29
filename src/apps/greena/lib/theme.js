// Paleta Laranja Moderna do Greena — Limpa, vibrante e focada em organização

export const ORANGE = {
  primary: '#F97316',       // Laranja vibrante principal
  primaryDark: '#EA580C',   // Laranja profundo
  primaryLight: '#FB923C',  // Laranja suave
  soft: '#FFF7ED',          // Fundo quente sutil
  softBorder: '#FED7AA',    // Borda quente
  gradient: 'linear-gradient(135deg, #FB923C 0%, #EA580C 100%)',
  gradientDark: 'linear-gradient(145deg, #EA580C 0%, #9A3412 100%)',

  bg: '#F8F5F2',
  surface: '#FFFFFF',
  border: 'rgba(28, 25, 23, 0.08)',
  text: '#1C1917',
  muted: '#78716C',
  hint: '#A8A29E',

  emerald: '#059669',
  emeraldSoft: '#ECFDF5',
  rose: '#DC2626',
  roseSoft: '#FEF2F2',
  amber: '#D97706',
  amberSoft: '#FFFBEB',
  indigo: '#4F46E5',
  indigoSoft: '#EEF2FF',
};

// Compatibilidade caso algum componente antigo ainda importe `greena`
export const greena = {
  jade: ORANGE.primary,
  terracota: ORANGE.rose,
  azul: ORANGE.indigo,
  ouro: ORANGE.amber,
  ameixa: ORANGE.primaryDark,
};

export function formatBRL(valor) {
  const num = Number(valor) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function currentMonthRef() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

export function shiftMonthRef(mesRef, delta) {
  const [y, m] = mesRef.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-01`;
}

export function formatMonthLabel(mesRef) {
  const [y, m] = mesRef.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  const label = dt.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function monthsUntilDate(dateStr) {
  if (!dateStr) return null;
  const now = new Date();
  const target = new Date(`${dateStr}T00:00:00`);
  const months = (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
  return Math.max(1, months);
}

export const cardStyle = {
  backgroundColor: ORANGE.surface,
  borderRadius: '20px',
  padding: '16px',
  border: `1px solid ${ORANGE.border}`,
  boxShadow: '0 4px 16px rgba(28, 25, 23, 0.04)',
};

export const inputStyle = {
  width: '100%',
  padding: '11px 13px',
  borderRadius: '12px',
  border: '1px solid #E7E5E4',
  backgroundColor: '#FAFAF9',
  color: ORANGE.text,
  fontSize: '0.88rem',
  outline: 'none',
  boxSizing: 'border-box',
  marginBottom: '12px',
};

export const labelStyle = {
  display: 'block',
  fontSize: '0.7rem',
  fontWeight: 800,
  color: ORANGE.muted,
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  marginBottom: '5px',
};
