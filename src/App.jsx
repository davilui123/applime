import { useState, useEffect } from 'react';
import {
  ChevronRight, LogOut, LayoutGrid, Flame, Shield, Zap, Clock,
  Target, Dumbbell, Download, CheckCircle2, ArrowRight, RotateCcw, Calendar, X,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { useHubSummary } from './hooks/useHubSummary';
import { usePwaInstall } from './hooks/usePwaInstall';
import AuthScreen from './components/AuthScreen';
import Treinuu from './apps/treinuu';
import Greena from './apps/greena';
import IntelMe from './apps/intelme';
import Dopa from './apps/dopa';
import InterGo from './apps/intergo';

function getUserDisplay(user) {
  const email = user?.email || '';
  const fullName = user?.user_metadata?.full_name?.trim() || email.split('@')[0] || 'Usuário';
  const firstName = fullName.split(/\s+/)[0] || fullName;
  const parts = fullName.split(/\s+/).filter(Boolean);
  const initials = parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : fullName.slice(0, 2).toUpperCase();
  return { fullName, firstName, email, initials };
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function getFormattedToday() {
  const str = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function App() {
  const { session, user, loading, signOut } = useAuth();
  const [currentApp, setCurrentApp] = useState('hub');
  const [hubRefreshKey, setHubRefreshKey] = useState(0);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [dismissPwaBanner, setDismissPwaBanner] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);

  const { loading: loadingSummary, summary } = useHubSummary(user, hubRefreshKey);
  const { canInstall, isInstalled, install } = usePwaInstall();

  const carouselItems = [
    {
      id: 'intergo',
      icon: '✈️',
      tag: 'NOVO APP',
      title: 'InterGo — Roteiros & Viagens',
      desc: 'Tailândia, China e Bolívia com mapa interativo, divisão de gastos e caixinha no Greena.',
      bg: 'linear-gradient(135deg, #0369A1 0%, #0284C7 60%, #0EA5E9 100%)',
      dark: true,
      accent: '#BAE6FD',
    },
    {
      id: 'dopa',
      logo: '/logo-dopa.png',
      tag: 'NOVO APP',
      title: 'Dopa — Roleta de Dopamina',
      desc: 'Treinuu, IntelMe e IBRead conectados + roleta numérica de micro-tarefas.',
      bg: 'linear-gradient(135deg, #ECFDF3 0%, #FFFFFF 100%)',
      dark: false,
      accent: '#2E9B5F',
    },
    {
      id: 'intelme',
      logo: '/logo-intelme.png',
      tag: 'EM DESTAQUE',
      title: 'IntelMe — Zere seu edital',
      desc: 'COREN (Quadrix), Mandarim HSK 1 com áudio, Swipe Sprint e Discursiva com IA.',
      bg: 'linear-gradient(135deg, #0C1B33 0%, #172554 100%)',
      dark: true,
      accent: '#38BDF8',
    },
    {
      id: 'greena',
      logo: '/logo-greena.png',
      tag: 'NOVO VISUAL',
      title: 'Greena — Dia do pagamento',
      desc: 'Abata contas em tempo real, acompanhe rendas extras, Viagem 2027 e acordos.',
      bg: 'linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)',
      dark: false,
      accent: '#EA580C',
    },
    {
      id: 'treinuu',
      logo: '/logo-treinuu.png',
      tag: 'CALISTENIA & CUIDADOS',
      title: 'Treinuu — Força e rotina diária',
      desc: 'Calistenia com guia visual, alongamento guiado, água e skincare.',
      bg: 'linear-gradient(135deg, #18181B 0%, #27272A 60%, #450A0A 100%)',
      dark: true,
      accent: '#EF4444',
    },
  ];

  useEffect(() => {
    if (!session || currentApp !== 'hub') return;
    const timer = setInterval(() => {
      setCarouselIndex((prev) => (prev + 1) % carouselItems.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [session, currentApp, carouselItems.length]);

  useEffect(() => {
    if (!session) {
      setCurrentApp('hub');
      setIsDrawerOpen(false);
    }
  }, [session]);

  function backToHub() {
    setCurrentApp('hub');
    setHubRefreshKey((k) => k + 1);
  }

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-main)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
      }}>
        <h1 style={{ color: 'var(--applime-dark-purple)', fontSize: '1.8rem', fontWeight: 900, letterSpacing: '-0.8px' }}>
          applime<span style={{ color: 'var(--applime-sage)', fontWeight: 400 }}>store</span>
        </h1>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 600 }}>Carregando sessão...</span>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  const { fullName, firstName, email, initials } = getUserDisplay(user);
  const { intelme, greena, treinuu, dopa } = summary;

  const pctQ = Math.min(100, Math.round((intelme.qHoje / Math.max(1, intelme.metaQ)) * 100));
  const pctM = Math.min(100, Math.round((intelme.minHoje / Math.max(1, intelme.metaM)) * 100));

  async function handleSignOut() {
    setIsDrawerOpen(false);
    setCurrentApp('hub');
    await signOut();
  }

  const appsList = [
    {
      id: 'intergo',
      label: 'InterGo',
      icon: '✈️',
      iconBg: 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%)',
      category: 'Viagens & Roteiros',
      desc: 'Tailândia, China e Bolívia · Mapa interativo, reservas, gastos e caixinha Greena.',
      badge: 'Conectado ao Greena',
      badgeColor: '#0284C7',
    },
    {
      id: 'dopa',
      label: 'Dopa',
      logo: '/logo-dopa.png',
      category: 'Dopamina & Micro-tarefas',
      desc: 'Roleta numérica de micro-tarefas ligada ao Treinuu, IntelMe e IBRead.',
      badge: dopa.concluidasHoje > 0
        ? `${dopa.concluidasHoje} feita${dopa.concluidasHoje > 1 ? 's' : ''} hoje · ${dopa.pendentes} na roleta`
        : dopa.pendentes > 0
          ? `${dopa.pendentes} número${dopa.pendentes > 1 ? 's' : ''} na roleta`
          : 'Gire a roleta de micro-vitórias',
      badgeColor: '#2E9B5F',
    },
    {
      id: 'intelme',
      label: 'IntelMe',
      logo: '/logo-intelme.png',
      category: 'Concursos & Idiomas',
      desc: 'COREN (Quadrix), Mandarim HSK 1, revisão espaçada e discursiva.',
      badge: intelme.metaBatida
        ? 'Ofensiva ok hoje'
        : `${intelme.qHoje}/${intelme.metaQ} questões · ${intelme.ligaNome}`,
      badgeColor: intelme.metaBatida ? '#10B981' : '#6366F1',
    },
    {
      id: 'greena',
      label: 'Greena',
      logo: '/logo-greena.png',
      category: 'Finanças',
      desc: 'Dia do pagamento, rendas extras, caixinha Viagem 2027 e acordos.',
      badge: greena.metasAtivas > 0
        ? `${greena.metasAtivas} caixinha${greena.metasAtivas > 1 ? 's' : ''} · ${greena.metasProgressoPct}%`
        : 'Contas do mês & Caixinhas',
      badgeColor: '#EA580C',
    },
    {
      id: 'treinuu',
      label: 'Treinuu',
      logo: '/logo-treinuu.png',
      category: 'Calistenia & Cuidados',
      desc: 'Calistenia, alongamento guiado, água, skincare e sono.',
      badge: treinuu.streak > 0 ? `${treinuu.streak} dias seguidos` : 'Pronto para treinar',
      badgeColor: '#DC2626',
    },
  ];

  const renderContent = () => {
    switch (currentApp) {
      case 'treinuu': return <Treinuu key={user.id} user={user} onBack={backToHub} />;
      case 'greena': return <Greena key={user.id} user={user} onBack={backToHub} />;
      case 'intelme': return <IntelMe key={user.id} user={user} onBack={backToHub} />;
      case 'dopa': return <Dopa key={user.id} user={user} onBack={backToHub} onNavigateApp={setCurrentApp} />;
      case 'intergo': return <InterGo key={user.id} user={user} onBack={backToHub} onNavigateApp={setCurrentApp} />;
      default: return renderLiveHub();
    }
  };

  const renderLiveHub = () => (
    <div style={{ maxWidth: '450px', margin: '0 auto', padding: '0 16px 44px', animation: 'fadeIn 0.3s ease' }}>
      {/* Saudação e data */}
      <div style={{ marginTop: '4px', marginBottom: '16px' }}>
        <div style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)' }}>
          {getFormattedToday()}
        </div>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--applime-dark-purple)', letterSpacing: '-0.4px', marginTop: '1px' }}>
          {getGreeting()}, {firstName}
        </h2>
      </div>

      {/* Banner de Instalação PWA (aparece quando o navegador permite instalar) */}
      {canInstall && !dismissPwaBanner && (
        <div style={{
          marginBottom: '14px',
          padding: '12px 14px',
          borderRadius: '18px',
          background: 'linear-gradient(135deg, rgba(61,123,128,0.12), rgba(177,230,209,0.28))',
          border: '1px solid rgba(61,123,128,0.22)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '11px',
              backgroundColor: 'var(--applime-dark-purple)', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <Download size={17} />
            </div>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--applime-dark-purple)' }}>
                Instalar Applime
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>
                Abra direto da tela inicial como app nativo.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={install}
              style={{
                padding: '7px 12px', borderRadius: '10px', border: 'none',
                backgroundColor: 'var(--applime-ocean)', color: '#fff',
                fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer',
              }}
            >
              Instalar
            </button>
            <button
              type="button"
              aria-label="Dispensar"
              onClick={() => setDismissPwaBanner(true)}
              style={{
                background: 'none', border: 'none', color: 'var(--text-muted)',
                cursor: 'pointer', padding: '4px', display: 'flex',
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* PAINEL VIVO — RESUMO DO DIA (Hero Card IntelMe) */}
      <div
        onClick={() => setCurrentApp('intelme')}
        style={{
          cursor: 'pointer',
          borderRadius: '24px',
          padding: '20px 18px',
          marginBottom: '12px',
          background: 'linear-gradient(145deg, #1E1B4B 0%, #0F172A 65%, #162B36 100%)',
          color: '#F8FAFC',
          boxShadow: '0 14px 36px rgba(39, 10, 51, 0.16)',
          border: '1px solid rgba(129, 140, 248, 0.25)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <span style={{
              fontSize: '0.66rem', fontWeight: 800, letterSpacing: '0.9px', textTransform: 'uppercase',
              color: '#A5B4FC', background: 'rgba(129,140,248,0.16)', padding: '3px 9px', borderRadius: '99px',
            }}>
              Resumo de Hoje · {intelme.cursoNome}
            </span>
            {intelme.diasProva !== null && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '3px',
                fontSize: '0.66rem', fontWeight: 800, color: '#FBBF24',
                background: 'rgba(251,191,36,0.14)', padding: '3px 8px', borderRadius: '99px',
              }}>
                <Calendar size={10} /> {intelme.diasProva}d
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '3px',
              fontSize: '0.74rem', fontWeight: 800, color: intelme.metaBatida ? '#34D399' : '#FBBF24',
            }}>
              <Flame size={14} /> {intelme.streak}
            </span>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '3px',
              fontSize: '0.72rem', fontWeight: 800, color: '#38BDF8',
            }}>
              <Shield size={12} /> {intelme.escudos}
            </span>
          </div>
        </div>

        {/* Status da meta diária */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '12px' }}>
          {intelme.metaBatida ? (
            <CheckCircle2 size={18} color="#34D399" />
          ) : (
            <Zap size={18} color="#FBBF24" />
          )}
          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#F8FAFC' }}>
            {loadingSummary
              ? 'Sincronizando seu dia...'
              : intelme.metaBatida
                ? 'Ofensiva garantida hoje!'
                : 'Foco na meta diária do IntelMe'}
          </span>
        </div>

        {/* Barras duplas: Questões + Tempo */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
          <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '9px 11px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#CBD5E1', marginBottom: '5px' }}>
              <span>Questões</span>
              <strong style={{ color: intelme.qHoje >= intelme.metaQ ? '#34D399' : '#fff' }}>
                {intelme.qHoje}/{intelme.metaQ}
              </strong>
            </div>
            <div style={{ height: '5px', borderRadius: '99px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pctQ}%`, borderRadius: '99px', background: intelme.qHoje >= intelme.metaQ ? '#34D399' : '#38BDF8', transition: 'width 0.4s ease' }} />
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '9px 11px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#CBD5E1', marginBottom: '5px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}><Clock size={10} /> Estudo</span>
              <strong style={{ color: intelme.minHoje >= intelme.metaM ? '#34D399' : '#fff' }}>
                {intelme.minHoje}/{intelme.metaM} min
              </strong>
            </div>
            <div style={{ height: '5px', borderRadius: '99px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pctM}%`, borderRadius: '99px', background: intelme.minHoje >= intelme.metaM ? '#34D399' : '#818CF8', transition: 'width 0.4s ease' }} />
            </div>
          </div>
        </div>

        {/* Rodapé do Hero Card */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.72rem', color: '#94A3B8', fontWeight: 600 }}>
            <span>Liga {intelme.ligaNome}</span>
            {intelme.srsDue > 0 && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '3px',
                color: '#34D399', background: 'rgba(16,185,129,0.16)', padding: '2px 7px', borderRadius: '99px', fontWeight: 700,
              }}>
                <RotateCcw size={10} /> {intelme.srsDue} revisões
              </span>
            )}
          </div>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: '4px',
            fontSize: '0.76rem', fontWeight: 800, color: '#34D399',
          }}>
            Estudar <ArrowRight size={14} />
          </span>
        </div>
      </div>

      {/* 2 CARDS VIVOS COMPACTOS (Greena + Treinuu) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '22px' }}>
        <div
          onClick={() => setCurrentApp('greena')}
          style={{
            cursor: 'pointer',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '18px',
            padding: '14px',
            border: '1px solid var(--border-light)',
            boxShadow: '0 4px 14px rgba(39,10,51,0.03)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: '#FFF7ED', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Target size={16} color="#EA580C" />
            </div>
            <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#EA580C', textTransform: 'uppercase' }}>Greena</span>
          </div>
          <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--applime-dark-purple)' }}>
            {greena.metasAtivas > 0 ? `${greena.metasProgressoPct}% metas` : 'Finanças'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {greena.metasAtivas > 0
              ? `${greena.metasAtivas} ativa${greena.metasAtivas > 1 ? 's' : ''}${greena.dividasAtivas > 0 ? ` · ${greena.dividasAtivas} dív.` : ''}`
              : 'Economia e metas'}
          </div>
        </div>

        <div
          onClick={() => setCurrentApp('treinuu')}
          style={{
            cursor: 'pointer',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '18px',
            padding: '14px',
            border: '1px solid var(--border-light)',
            boxShadow: '0 4px 14px rgba(39,10,51,0.03)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(61,123,128,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Dumbbell size={16} color="var(--applime-ocean)" />
            </div>
            <span style={{ fontSize: '0.64rem', fontWeight: 800, color: 'var(--applime-ocean)', textTransform: 'uppercase' }}>Treinuu</span>
          </div>
          <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--applime-dark-purple)' }}>
            {treinuu.streak > 0 ? `${treinuu.streak} dias` : 'Treino'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {treinuu.score !== null ? `Score ${treinuu.score}/100` : 'Calistenia & cuidados'}
          </div>
        </div>
      </div>

      {/* CARROSSEL APPLIME STORE */}
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '22px', width: '100%', marginBottom: '10px' }}>
        <div style={{
          display: 'flex',
          transition: 'transform 0.45s cubic-bezier(0.4, 0, 0.2, 1)',
          transform: `translateX(-${carouselIndex * 100}%)`,
          width: '100%',
        }}>
          {carouselItems.map((item) => (
            <div
              key={item.id}
              onClick={() => setCurrentApp(item.id)}
              style={{ width: '100%', flexBasis: '100%', flexShrink: 0, cursor: 'pointer', boxSizing: 'border-box' }}
            >
              <div style={{
                background: item.bg,
                padding: '18px 20px',
                border: item.dark ? '1px solid rgba(56,189,248,0.22)' : '1px solid var(--border-light)',
                minHeight: '132px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                boxSizing: 'border-box',
              }}>
                {item.logo ? (
                  <img
                    src={item.logo}
                    alt={item.title}
                    style={{ width: 58, height: 58, borderRadius: 16, objectFit: 'cover', flexShrink: 0, boxShadow: '0 6px 18px rgba(0,0,0,0.12)' }}
                  />
                ) : (
                  <div style={{
                    width: 58,
                    height: 58,
                    borderRadius: 16,
                    background: item.dark
                      ? 'linear-gradient(135deg, rgba(236,72,153,0.4), rgba(139,92,246,0.4))'
                      : 'rgba(61,123,128,0.1)',
                    border: item.dark ? '1px solid rgba(255,255,255,0.22)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.8rem',
                    flexShrink: 0,
                  }}>
                    {item.icon}
                  </div>
                )}
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: '0.62rem', fontWeight: 800, color: item.accent, letterSpacing: '1px', display: 'block', marginBottom: 3 }}>
                    {item.tag}
                  </span>
                  <h3 style={{ color: item.dark ? '#F8FAFC' : 'var(--applime-dark-purple)', fontSize: '1.05rem', fontWeight: 800, marginBottom: 4, lineHeight: 1.25 }}>
                    {item.title}
                  </h3>
                  <p style={{ color: item.dark ? '#CBD5E1' : 'var(--text-muted)', fontSize: '0.75rem', lineHeight: 1.38 }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* DOTS DO CARROSSEL */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginBottom: '20px' }}>
        {carouselItems.map((_, i) => (
          <div
            key={i}
            onClick={() => setCarouselIndex(i)}
            style={{
              width: carouselIndex === i ? '18px' : '6px',
              height: '6px',
              borderRadius: '3px',
              backgroundColor: 'var(--applime-ocean)',
              opacity: carouselIndex === i ? 1 : 0.25,
              transition: 'all 0.25s ease',
              cursor: 'pointer',
            }}
          />
        ))}
      </div>

      <h3 style={{ color: 'var(--applime-dark-purple)', fontSize: '1.02rem', marginBottom: '12px', fontWeight: 800, letterSpacing: '-0.2px' }}>
        Seus Aplicativos
      </h3>

      {/* LISTA DE APLICATIVOS COM STATUS AO VIVO */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {appsList.map((app) => (
          <div
            key={app.id}
            onClick={() => setCurrentApp(app.id)}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: '18px',
              padding: '13px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              border: '1px solid var(--border-light)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.015)',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
              {app.logo ? (
                <img
                  src={app.logo}
                  alt={app.label}
                  style={{ width: '48px', height: '48px', borderRadius: '14px', objectFit: 'cover', flexShrink: 0, border: '1px solid rgba(61,123,128,0.1)' }}
                />
              ) : (
                <div style={{
                  fontSize: '1.55rem',
                  background: app.iconBg || 'var(--bg-main)',
                  width: '48px',
                  height: '48px',
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1px solid rgba(61,123,128,0.08)',
                  flexShrink: 0,
                }}>
                  {app.icon}
                </div>
              )}
              <div style={{ textAlign: 'left', minWidth: 0 }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.62rem', display: 'block', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  {app.category}
                </span>
                <span style={{ color: 'var(--applime-dark-purple)', fontWeight: 800, fontSize: '0.96rem', display: 'block', letterSpacing: '-0.2px' }}>
                  {app.label}
                </span>
                <span style={{
                  display: 'inline-block',
                  marginTop: '3px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: app.badgeColor,
                }}>
                  {app.badge}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setCurrentApp(app.id); }}
              style={{
                backgroundColor: 'rgba(61, 123, 128, 0.08)',
                color: 'var(--applime-ocean)',
                border: 'none',
                padding: '7px 15px',
                borderRadius: '20px',
                fontWeight: 800,
                fontSize: '0.75rem',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              ABRIR
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-main)', position: 'relative', overflowX: 'hidden' }}>
      {currentApp === 'hub' && (
        <div style={{ maxWidth: '450px', margin: '0 auto', padding: '18px 16px 0' }}>
          <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <img src="/logo-applime.png" alt="Applime" style={{ width: '34px', height: '34px', borderRadius: '10px', objectFit: 'cover' }} />
              <h1 style={{ color: 'var(--applime-dark-purple)', fontSize: '1.55rem', fontWeight: 900, letterSpacing: '-0.8px' }}>
                applime<span style={{ color: 'var(--applime-sage)', fontWeight: 400 }}>store</span>
              </h1>
            </div>
            <div
              onClick={() => setIsDrawerOpen(true)}
              title={email}
              style={{
                width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--applime-mint)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.8rem',
                color: 'var(--applime-dark-purple)', border: '2px solid var(--applime-sage)', cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(119,177,169,0.2)',
              }}
            >
              {initials}
            </div>
          </header>
        </div>
      )}

      {/* DRAWER DO USUÁRIO */}
      {isDrawerOpen && (
        <div
          onClick={() => setIsDrawerOpen(false)}
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(39, 10, 51, 0.25)', zIndex: 100,
            display: 'flex', justifyContent: 'flex-end', backdropFilter: 'blur(2px)', animation: 'fadeIn 0.2s ease',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--bg-surface)', width: '270px', height: '100vh',
              display: 'flex', flexDirection: 'column', boxShadow: '-8px 0 32px rgba(39, 10, 51, 0.06)',
            }}
          >
            <div style={{ padding: '32px 24px 24px', background: 'linear-gradient(135deg, #F0F5F4 0%, #FFFFFF 100%)', borderBottom: '1px solid var(--border-light)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--applime-mint)', border: '2px solid var(--applime-sage)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1rem', color: 'var(--applime-dark-purple)', marginBottom: '12px' }}>
                {initials}
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--applime-dark-purple)', letterSpacing: '-0.2px', wordBreak: 'break-word' }}>{fullName}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '1px', fontWeight: 500, wordBreak: 'break-all' }}>{email}</div>
            </div>

            <div style={{ padding: '16px 8px', flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div
                onClick={() => { backToHub(); setIsDrawerOpen(false); }}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderRadius: '12px', fontSize: '0.88rem', color: 'var(--applime-dark-purple)', fontWeight: 600, cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <LayoutGrid size={18} strokeWidth={2.2} style={{ color: 'var(--applime-ocean)' }} />
                  <span>Painel Inicial</span>
                </div>
                <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} />
              </div>

              {canInstall && (
                <div
                  onClick={async () => { await install(); setIsDrawerOpen(false); }}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderRadius: '12px', fontSize: '0.88rem', color: 'var(--applime-ocean)', fontWeight: 700, cursor: 'pointer', background: 'rgba(61,123,128,0.06)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Download size={18} strokeWidth={2.2} />
                    <span>Instalar App (PWA)</span>
                  </div>
                  <ChevronRight size={14} />
                </div>
              )}

              {isInstalled && (
                <div style={{ padding: '10px 16px', fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={14} color="#10B981" />
                  <span>App instalado como PWA</span>
                </div>
              )}
            </div>

            <div style={{ padding: '16px', borderTop: '1px solid var(--border-light)' }}>
              <button
                onClick={handleSignOut}
                style={{
                  width: '100%', padding: '10px', borderRadius: '12px', border: '1px solid rgba(226, 75, 74, 0.15)',
                  background: 'rgba(226, 75, 74, 0.04)', color: '#E24B4A', cursor: 'pointer', fontSize: '0.82rem',
                  fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                }}
              >
                <LogOut size={14} strokeWidth={2.5} />
                <span>Fechar Sessão</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main style={{ width: '100%' }}>
        {renderContent()}
      </main>
    </div>
  );
}

export default App;
