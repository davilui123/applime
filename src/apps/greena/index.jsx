import { useState } from 'react';
import { ArrowLeft, CalendarCheck2, PiggyBank, Handshake, PieChart } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useGreenaPlan } from './hooks/useGreenaPlan';
import { ORANGE } from './lib/theme';
import PaydayView from './views/PaydayView';
import CaixinhasView from './views/CaixinhasView';
import DividasAcordoView from './views/DividasAcordoView';
import ResumoView from './views/ResumoView';

const TABS = [
  { id: 'mes', label: 'Mês', icon: CalendarCheck2 },
  { id: 'caixinhas', label: 'Caixinhas', icon: PiggyBank },
  { id: 'dividas', label: 'Dívidas', icon: Handshake },
  { id: 'resumo', label: 'Resumo', icon: PieChart },
];

export default function Greena({ onBack, user: propUser }) {
  const { user: authUser } = useAuth();
  const user = propUser ?? authUser;
  const plan = useGreenaPlan(user);
  const [tab, setTab] = useState('mes');

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: ORANGE.bg,
      paddingBottom: 92,
      color: ORANGE.text,
    }}>
      <div style={{ maxWidth: 450, margin: '0 auto', padding: '16px 16px 0' }}>
        {/* Header Laranja Limpo */}
        <header style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 16, backgroundColor: '#fff', padding: '10px 14px',
          borderRadius: 20, border: `1px solid ${ORANGE.border}`,
          boxShadow: '0 4px 14px rgba(28,25,23,0.04)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Voltar ao Hub"
                style={{
                  width: 36, height: 36, borderRadius: 12, border: 'none',
                  backgroundColor: ORANGE.soft, color: ORANGE.primaryDark,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                }}
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <img
              src="/logo-greena.png"
              alt="Greena"
              style={{ width: 38, height: 38, borderRadius: 11, objectFit: 'cover', border: `1px solid ${ORANGE.softBorder}` }}
            />
            <div>
              <div style={{ fontSize: '1.1rem', fontWeight: 900, letterSpacing: '-0.4px', color: ORANGE.primaryDark }}>
                Greena
              </div>
              <div style={{ fontSize: '0.66rem', fontWeight: 700, color: ORANGE.muted }}>
                Pagamento · Caixinhas · Acordos
              </div>
            </div>
          </div>

          <span style={{
            fontSize: '0.68rem', fontWeight: 800, padding: '5px 10px', borderRadius: 99,
            background: ORANGE.soft, color: ORANGE.primaryDark, border: `1px solid ${ORANGE.softBorder}`,
          }}>
            Organização
          </span>
        </header>

        {plan.loading ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: ORANGE.muted, fontSize: '0.86rem' }}>
            Carregando seu planejamento...
          </div>
        ) : (
          <>
            {tab === 'mes' && <PaydayView plan={plan} />}
            {tab === 'caixinhas' && <CaixinhasView plan={plan} />}
            {tab === 'dividas' && <DividasAcordoView plan={plan} />}
            {tab === 'resumo' && <ResumoView plan={plan} />}
          </>
        )}
      </div>

      {/* Navbar Inferior (4 abas diretas ao ponto) */}
      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
        borderTop: `1px solid ${ORANGE.border}`,
        display: 'flex', justifyContent: 'space-around',
        padding: '10px 8px calc(10px + env(safe-area-inset-bottom))',
        zIndex: 50,
      }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                color: active ? ORANGE.primaryDark : ORANGE.muted,
                padding: '2px 14px', position: 'relative',
              }}
            >
              {active && (
                <div style={{
                  position: 'absolute', top: -6, width: 18, height: 3, borderRadius: 99,
                  background: ORANGE.gradient,
                }} />
              )}
              <Icon size={20} strokeWidth={active ? 2.5 : 2} />
              <span style={{ fontSize: '0.64rem', fontWeight: active ? 800 : 600 }}>{t.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
