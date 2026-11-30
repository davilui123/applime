import {
  Languages, Coins, FileCheck2, Clock, Plug, ShieldAlert,
  Calendar, Smartphone, MessageSquare, Lightbulb, MapPin, Plus,
} from 'lucide-react';
import { IG } from '../lib/theme';

export default function CountryBriefingCard({ briefing, onCreateTrip, createLabel }) {
  if (!briefing) {
    return (
      <div style={{
        backgroundColor: '#FFFFFF', border: `1px solid ${IG.border}`,
        borderRadius: 20, padding: '20px 16px', textAlign: 'center', color: IG.muted, fontSize: '0.82rem',
      }}>
        Briefing detalhado disponível para Tailândia, China e Bolívia. Em breve adicionaremos mais países!
      </div>
    );
  }

  const specs = [
    { Icon: Languages, label: 'Idioma', value: briefing.idioma, color: '#0284C7' },
    { Icon: Coins, label: 'Moeda', value: briefing.moeda, color: '#059669' },
    { Icon: FileCheck2, label: 'Visto (BR)', value: briefing.visto, color: '#7C3AED' },
    { Icon: Clock, label: 'Fuso Horário', value: briefing.fuso, color: '#EA580C' },
    { Icon: Plug, label: 'Tomada / Voltagem', value: briefing.tomada, color: '#475569' },
    { Icon: ShieldAlert, label: 'Vacinas & Saúde', value: briefing.vacina, color: '#DC2626' },
  ];

  return (
    <div style={{ animation: 'igFadeUp 0.25s ease', display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* FOTO HERO DO PONTO TURÍSTICO + BANDEIRA */}
      <div style={{
        position: 'relative',
        borderRadius: 22,
        overflow: 'hidden',
        backgroundColor: '#0F172A',
        boxShadow: '0 12px 30px rgba(15, 23, 42, 0.14)',
      }}>
        <img
          src={briefing.image}
          alt={briefing.pontoTuristico}
          style={{ width: '100%', height: 210, objectFit: 'cover', display: 'block' }}
        />
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(180deg, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.82) 100%)',
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '14px 16px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{
              padding: '4px 10px', borderRadius: 99,
              backgroundColor: 'rgba(15, 23, 42, 0.62)', backdropFilter: 'blur(8px)',
              color: '#F8FAFC', fontSize: '0.68rem', fontWeight: 800,
              display: 'inline-flex', alignItems: 'center', gap: 4,
            }}>
              <MapPin size={11} color="#38BDF8" /> {briefing.pontoTuristico}
            </span>
            <span style={{ fontSize: '1.6rem', filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.4))' }}>
              {briefing.bandeira}
            </span>
          </div>

          <div>
            <h2 style={{ fontSize: '1.42rem', fontWeight: 900, color: '#FFFFFF', margin: 0, lineHeight: 1.1 }}>
              {briefing.pais}
            </h2>
            <div style={{ fontSize: '0.76rem', color: '#E2E8F0', fontWeight: 600, marginTop: 3 }}>
              Capital: {briefing.capital}
            </div>
          </div>
        </div>
      </div>

      {/* RESUMO + MELHOR ÉPOCA */}
      <div style={{
        backgroundColor: '#FFFFFF', border: `1px solid ${IG.border}`,
        borderRadius: 18, padding: '14px 15px',
      }}>
        <p style={{ fontSize: '0.82rem', color: IG.textSecondary, lineHeight: 1.5, margin: '0 0 10px' }}>
          {briefing.resumo}
        </p>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '6px 11px', borderRadius: 10, backgroundColor: IG.blueSoft, color: IG.blueDark,
          fontSize: '0.72rem', fontWeight: 800,
        }}>
          <Calendar size={13} /> Melhor época: {briefing.melhorEpoca}
        </div>
      </div>

      {/* BOTÃO OPCIONAL PARA CRIAR A VIAGEM A PARTIR DO BRIEFING */}
      {onCreateTrip && (
        <button
          type="button"
          onClick={onCreateTrip}
          style={{
            width: '100%', padding: '14px', borderRadius: 15, border: 'none',
            background: IG.headerBg, color: '#FFFFFF', fontSize: '0.9rem', fontWeight: 900,
            cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
            boxShadow: '0 8px 22px rgba(2, 132, 199, 0.28)',
          }}
        >
          <Plus size={17} strokeWidth={2.8} />
          {createLabel || `Criar roteiro para ${briefing.pais}`}
        </button>
      )}

      {/* FICHA TÉCNICA (6 CARDS) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
        {specs.map(({ Icon, label, value, color }) => (
          <div
            key={label}
            style={{
              backgroundColor: '#FFFFFF', border: `1px solid ${IG.border}`,
              borderRadius: 16, padding: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
              <Icon size={14} color={color} />
              <span style={{ fontSize: '0.68rem', fontWeight: 800, color: IG.muted, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                {label}
              </span>
            </div>
            <div style={{ fontSize: '0.76rem', fontWeight: 700, color: IG.text, lineHeight: 1.38 }}>
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* APPS ESSENCIAIS */}
      <div style={{ backgroundColor: '#FFFFFF', border: `1px solid ${IG.border}`, borderRadius: 18, padding: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 9, fontSize: '0.78rem', fontWeight: 900, color: IG.text }}>
          <Smartphone size={15} color={IG.blue} /> Apps essenciais para baixar antes
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {briefing.appsEssenciais.map((app) => (
            <span
              key={app}
              style={{
                padding: '5px 10px', borderRadius: 99,
                backgroundColor: IG.surfaceSoft, border: `1px solid ${IG.border}`,
                fontSize: '0.72rem', fontWeight: 700, color: IG.textSecondary,
              }}
            >
              {app}
            </span>
          ))}
        </div>
      </div>

      {/* FRASES DE SOBREVIVÊNCIA */}
      <div style={{ backgroundColor: '#FFFFFF', border: `1px solid ${IG.border}`, borderRadius: 18, padding: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 900, color: IG.text }}>
          <MessageSquare size={15} color={IG.violet} /> Frases úteis no idioma local
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {briefing.frases.map((f) => (
            <div
              key={f.local}
              style={{
                padding: '9px 11px', borderRadius: 12, backgroundColor: IG.surfaceSoft,
                border: `1px solid ${IG.border}`,
              }}
            >
              <div style={{ fontSize: '0.82rem', fontWeight: 900, color: IG.blueDark }}>{f.local}</div>
              <div style={{ fontSize: '0.72rem', color: IG.muted, marginTop: 2 }}>{f.significado}</div>
            </div>
          ))}
        </div>
      </div>

      {/* DICAS DE OURO */}
      <div style={{
        backgroundColor: '#FFFBEB', border: '1px solid #FDE68A',
        borderRadius: 18, padding: '14px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, fontSize: '0.78rem', fontWeight: 900, color: '#92400E' }}>
          <Lightbulb size={15} color="#D97706" /> Dicas de ouro
        </div>
        <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.76rem', color: '#78350F', lineHeight: 1.45 }}>
          {briefing.dicas.map((d, i) => <li key={i}>{d}</li>)}
        </ul>
      </div>
    </div>
  );
}
