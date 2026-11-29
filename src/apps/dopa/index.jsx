import { useState, useMemo } from 'react';
import {
  ArrowLeft, Dumbbell, GraduationCap, BookOpen, CheckCircle2,
  Plus, Trash2, Briefcase, Home, Sparkles, ListChecks, Dices,
  Eye, EyeOff, RefreshCw, ChevronDown, ChevronUp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDopaData } from './hooks/useDopaData';
import { DOPA, DOPA_CSS, EFFORT_META, STARTER_PACKS, playWheelTick } from './lib/theme';
import NumericRoulette from './components/NumericRoulette';
import DrawnTaskCard from './components/DrawnTaskCard';

function formatHour(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function ScoreRing({ score }) {
  const size = 128;
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  const dashOffset = c * (1 - pct / 100);

  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '0 auto' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="dopaRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#65C43E" />
            <stop offset="38%" stopColor="#2E9B5F" />
            <stop offset="72%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E8EFEA" strokeWidth="8.5" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#dopaRingGrad)"
          strokeWidth="8.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: '1.95rem', fontWeight: 900, color: DOPA.text, lineHeight: 1 }}>
          {pct}
        </span>
        <span style={{ fontSize: '0.68rem', color: DOPA.muted, fontWeight: 700, marginTop: 2 }}>
          de 100
        </span>
      </div>
    </div>
  );
}

export default function Dopa({ user: userProp, onBack, onNavigateApp }) {
  const { user: authUser } = useAuth();
  const user = userProp || authUser;

  const {
    loading,
    pendentes,
    concluidasHoje,
    pilares,
    dopaScore,
    recarregar,
    adicionarTarefa,
    adicionarLote,
    concluirTarefa,
    removerTarefa,
  } = useDopaData(user);

  const [tab, setTab] = useState('roleta');
  const [filtroCat, setFiltroCat] = useState('todas');
  const [drawnTask, setDrawnTask] = useState(null);

  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState('pessoal');
  const [minutos, setMinutos] = useState(5);
  const [salvando, setSalvando] = useState(false);
  const [carregandoPack, setCarregandoPack] = useState(null);
  const [showPacks, setShowPacks] = useState(false);
  const [showPilares, setShowPilares] = useState(true);
  const [toast, setToast] = useState(null);
  const [pilePulse, setPilePulse] = useState(false);
  const [modoMisterio, setModoMisterio] = useState(false);

  const filteredPending = useMemo(() => {
    if (filtroCat === 'todas') return pendentes;
    return pendentes.filter((t) => t.categoria === filtroCat);
  }, [pendentes, filtroCat]);

  const countPessoal = useMemo(() => pendentes.filter((t) => t.categoria === 'pessoal').length, [pendentes]);
  const countTrabalho = useMemo(() => pendentes.filter((t) => t.categoria === 'trabalho').length, [pendentes]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }

  async function handleAddTask(e) {
    e.preventDefault();
    if (!titulo.trim() || salvando) return;
    setSalvando(true);
    const created = await adicionarTarefa({ titulo, categoria, minutos });
    setSalvando(false);
    if (created) {
      playWheelTick(160);
      setTitulo('');
      showToast(`Número #${String(created.numero).padStart(2, '0')} adicionado à roleta!`);
    }
  }

  async function handleLoadPack(pack) {
    if (carregandoPack) return;
    setCarregandoPack(pack.id);
    const added = await adicionarLote(pack.items, pack.categoria);
    setCarregandoPack(null);
    if (added > 0) {
      playWheelTick(220);
      showToast(`${added} micro-tarefas numeradas foram para a roleta!`);
      setShowPacks(false);
    } else {
      showToast('Essas ideias já estão ativas na roleta.');
    }
  }

  async function handleCompleteDrawn(id) {
    await concluirTarefa(id);
    setDrawnTask(null);
    setPilePulse(true);
    setTimeout(() => setPilePulse(false), 900);
  }

  const microPct = Math.min(100, concluidasHoje.length * 40);
  const pillarsList = [
    {
      key: 'treinuu',
      name: 'Treinuu',
      score: pilares.treinuu.done ? 100 : 0,
      status: pilares.treinuu.status,
      color: '#2E9B5F',
      pillBg: '#D8F3E3',
      Icon: Dumbbell,
      appTarget: 'treinuu',
    },
    {
      key: 'intelme',
      name: 'IntelMe',
      score: pilares.intelme.metaBatida ? 100 : pilares.intelme.done ? 65 : 0,
      status: pilares.intelme.status,
      color: '#3B82F6',
      pillBg: '#DBEAFE',
      Icon: GraduationCap,
      appTarget: 'intelme',
    },
    {
      key: 'ibread',
      name: 'IBRead',
      score: pilares.ibread.done ? 100 : 0,
      status: pilares.ibread.status,
      color: '#8B5CF6',
      pillBg: '#EDE9FE',
      Icon: BookOpen,
      appTarget: null,
    },
    {
      key: 'micro',
      name: 'Roleta',
      score: microPct,
      status: `${concluidasHoje.length} feitas`,
      color: '#F59E0B',
      pillBg: '#FEF3C7',
      Icon: Sparkles,
      appTarget: null,
    },
  ];

  const packsOpen = showPacks || (!loading && pendentes.length === 0);

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: DOPA.bg,
      color: DOPA.text,
      paddingBottom: 48,
    }}>
      <style>{DOPA_CSS}</style>

      {/* HEADER VERDE CURVADO (INSPIRADO NA REFERÊNCIA + LOGO DO DOPA) */}
      <header style={{
        background: DOPA.headerBg,
        color: '#FFFFFF',
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
        paddingBottom: 42,
      }}>
        <div style={{
          maxWidth: 450,
          margin: '0 auto',
          padding: '14px 16px 8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={onBack}
              aria-label="Voltar ao Hub"
              style={{
                width: 34,
                height: 34,
                borderRadius: 11,
                border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(255,255,255,0.14)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={16} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img
                src="/logo-dopa.png"
                alt="Dopa"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  objectFit: 'cover',
                  backgroundColor: '#FFFFFF',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.14)',
                }}
              />
              <div>
                <h1 style={{ fontSize: '1.14rem', fontWeight: 900, letterSpacing: '-0.3px', lineHeight: 1.05, color: '#FFFFFF' }}>
                  Dopa
                </h1>
                <span style={{ fontSize: '0.64rem', color: 'rgba(255,255,255,0.86)', fontWeight: 600 }}>
                  Micro-vitórias &amp; hábitos
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={() => setTab('tarefas')}
              style={{
                padding: '6px 11px',
                borderRadius: 99,
                border: 'none',
                background: '#FFFFFF',
                color: DOPA.greenDark,
                fontSize: '0.74rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                animation: pilePulse ? 'dopaPilePulse 0.8s ease' : undefined,
              }}
            >
              <CheckCircle2 size={13} color={DOPA.green} />
              {concluidasHoje.length} hoje
            </button>
          </div>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL SOBREPONDO O HEADER VERDE */}
      <div style={{ maxWidth: 450, margin: '-30px auto 0', padding: '0 16px' }}>
        {/* CARD FLUTUANTE DE DOPAMINA DO DIA + PILARES */}
        <section style={{
          backgroundColor: DOPA.surface,
          borderRadius: 22,
          padding: '15px 16px',
          border: `1px solid ${DOPA.border}`,
          boxShadow: '0 10px 28px rgba(19, 42, 34, 0.06)',
          marginBottom: 14,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: showPilares ? 10 : 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 800, color: DOPA.text }}>
                Dopamina de hoje
              </span>
              <button
                type="button"
                onClick={recarregar}
                aria-label="Sincronizar pilares"
                style={{
                  background: 'none', border: 'none', color: DOPA.hint,
                  cursor: 'pointer', display: 'inline-flex', padding: 2,
                }}
              >
                <RefreshCw size={12} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowPilares((s) => !s)}
              style={{
                background: DOPA.greenSoft,
                color: DOPA.greenDark,
                border: 'none',
                borderRadius: 99,
                padding: '4px 10px',
                fontSize: '0.72rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              {dopaScore}/100
              {showPilares ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>

          {showPilares && (
            <>
              <div style={{ marginBottom: 14 }}>
                <ScoreRing score={dopaScore} />
              </div>

              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: DOPA.textSecondary, textAlign: 'center', marginBottom: 10 }}>
                Pontuação por pilar
              </div>

              {/* 4 Colunas estilo "Pontuação por pilar" da referência */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                {pillarsList.map(({ key, name, score, status, color, pillBg, Icon, appTarget }) => {
                  const clickable = Boolean(appTarget && onNavigateApp);
                  return (
                    <div
                      key={key}
                      onClick={clickable ? () => onNavigateApp(appTarget) : undefined}
                      title={status}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        cursor: clickable ? 'pointer' : 'default',
                      }}
                    >
                      <div style={{
                        width: '100%',
                        borderRadius: 16,
                        backgroundColor: score > 0 ? pillBg : '#F1F5F3',
                        padding: '8px 4px 10px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 6,
                        border: score > 0 ? `1px solid ${color}33` : `1px solid ${DOPA.border}`,
                        transition: 'all 0.25s ease',
                      }}>
                        <div style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          backgroundColor: score > 0 ? color : '#CBD8D1',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <Icon size={15} strokeWidth={2.4} />
                        </div>
                        <span style={{
                          fontSize: '0.86rem',
                          fontWeight: 900,
                          color: score > 0 ? DOPA.text : DOPA.hint,
                        }}>
                          {score}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: DOPA.textSecondary, marginTop: 5 }}>
                        {name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* SEGMENTED TABS BRANCAS */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 6,
          padding: 4,
          borderRadius: 16,
          backgroundColor: '#FFFFFF',
          border: `1px solid ${DOPA.border}`,
          marginBottom: 14,
          boxShadow: '0 4px 12px rgba(19, 42, 34, 0.03)',
        }}>
          <button
            type="button"
            onClick={() => setTab('roleta')}
            style={{
              padding: '9px 10px',
              borderRadius: 12,
              border: 'none',
              background: tab === 'roleta' ? DOPA.green : 'transparent',
              color: tab === 'roleta' ? '#FFFFFF' : DOPA.muted,
              fontSize: '0.8rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <Dices size={15} />
            Roleta ({pendentes.length})
          </button>

          <button
            type="button"
            onClick={() => setTab('tarefas')}
            style={{
              padding: '9px 10px',
              borderRadius: 12,
              border: 'none',
              background: tab === 'tarefas' ? DOPA.green : 'transparent',
              color: tab === 'tarefas' ? '#FFFFFF' : DOPA.muted,
              fontSize: '0.8rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <ListChecks size={15} />
            Concluídas &amp; Fila
          </button>
        </div>

        {/* TOAST */}
        {toast && (
          <div style={{
            marginBottom: 12,
            padding: '10px 14px',
            borderRadius: 14,
            backgroundColor: DOPA.greenSoft,
            border: `1px solid ${DOPA.greenBorder}`,
            color: DOPA.greenDark,
            fontSize: '0.78rem',
            fontWeight: 800,
            textAlign: 'center',
            animation: 'dopaFadeUp 0.25s ease',
          }}>
            {toast}
          </div>
        )}

        {/* ==================== ABA 1: ROLETA ==================== */}
        {tab === 'roleta' && (
          <div style={{ animation: 'dopaFadeUp 0.25s ease' }}>
            {/* Filtros Pessoal / Trabalho */}
            <div style={{ display: 'flex', gap: 7, marginBottom: 14 }}>
              {[
                { id: 'todas', label: `Todas (${pendentes.length})` },
                { id: 'pessoal', label: `Pessoal (${countPessoal})`, Icon: Home, color: DOPA.green },
                { id: 'trabalho', label: `Trabalho (${countTrabalho})`, Icon: Briefcase, color: DOPA.sky },
              ].map((f) => {
                const active = filtroCat === f.id;
                const FIcon = f.Icon;
                return (
                  <button
                    key={f.id}
                    type="button"
                    disabled={Boolean(drawnTask)}
                    onClick={() => setFiltroCat(f.id)}
                    style={{
                      flex: 1,
                      padding: '8px 6px',
                      borderRadius: 12,
                      border: `1px solid ${active ? DOPA.green : DOPA.border}`,
                      backgroundColor: active ? DOPA.greenSoft : '#FFFFFF',
                      color: active ? DOPA.greenDark : DOPA.muted,
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      cursor: drawnTask ? 'default' : 'pointer',
                      opacity: drawnTask ? 0.55 : 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                    }}
                  >
                    {FIcon && <FIcon size={12} color={active ? DOPA.greenDark : f.color} />}
                    {f.label}
                  </button>
                );
              })}
            </div>

            {/* PALCO PRINCIPAL: CARD SORTEADO OU ROLETA NUMÉRICA */}
            <div style={{ marginBottom: 16 }}>
              {drawnTask ? (
                <DrawnTaskCard
                  task={drawnTask}
                  onComplete={handleCompleteDrawn}
                  onReturn={() => setDrawnTask(null)}
                />
              ) : (
                <div style={{
                  backgroundColor: '#FFFFFF',
                  border: `1px solid ${DOPA.border}`,
                  borderRadius: 24,
                  padding: '18px 16px 16px',
                  boxShadow: '0 8px 24px rgba(19, 42, 34, 0.05)',
                }}>
                  <div style={{ textAlign: 'center', marginBottom: 10 }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '3px 10px',
                      borderRadius: 99,
                      backgroundColor: DOPA.greenSoft,
                      color: DOPA.greenDark,
                      fontSize: '0.66rem',
                      fontWeight: 800,
                      letterSpacing: '0.6px',
                      textTransform: 'uppercase',
                    }}>
                      Roleta de números misteriosos
                    </span>
                  </div>
                  <NumericRoulette
                    tasks={filteredPending}
                    onDrawn={(task) => setDrawnTask(task)}
                  />
                </div>
              )}
            </div>

            {/* PILHA DE CONCLUÍDAS HOJE (ESTILO CARD DESTACADO VERDE DA REFERÊNCIA) */}
            {concluidasHoje.length > 0 && (
              <div style={{
                marginBottom: 16,
                borderRadius: 20,
                backgroundColor: '#FFFFFF',
                border: `1.5px solid ${DOPA.green}`,
                overflow: 'hidden',
                boxShadow: '0 6px 18px rgba(46, 155, 95, 0.08)',
                animation: pilePulse ? 'dopaPilePulse 0.8s ease' : undefined,
              }}>
                <div style={{
                  backgroundColor: DOPA.green,
                  color: '#FFFFFF',
                  padding: '6px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <CheckCircle2 size={13} /> Concluídas hoje ({concluidasHoje.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('tarefas')}
                    style={{
                      background: 'none', border: 'none', color: '#FFFFFF',
                      fontSize: '0.68rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline',
                    }}
                  >
                    Ver todas
                  </button>
                </div>

                <div style={{ padding: '12px 14px', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {concluidasHoje.slice(0, 6).map((t) => (
                    <span
                      key={t.id}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 99,
                        backgroundColor: DOPA.greenSoft,
                        border: `1px solid ${DOPA.greenBorder}`,
                        color: DOPA.greenDark,
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        maxWidth: '100%',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      #{String(t.numero).padStart(2, '0')} · {t.titulo}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* ADICIONAR NOVA MICRO-TAREFA */}
            <form
              onSubmit={handleAddTask}
              style={{
                backgroundColor: '#FFFFFF',
                border: `1px solid ${DOPA.border}`,
                borderRadius: 22,
                padding: '16px',
                marginBottom: 14,
                boxShadow: '0 6px 18px rgba(19, 42, 34, 0.04)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 800, color: DOPA.text }}>
                  Nova micro-tarefa
                </span>
                <span style={{ fontSize: '0.68rem', color: DOPA.muted, fontWeight: 600 }}>
                  Ganha número aleatório
                </span>
              </div>

              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex: Responder mensagem adiada ou arrumar a mesa..."
                maxLength={120}
                style={{
                  width: '100%',
                  padding: '12px 13px',
                  borderRadius: 13,
                  border: `1px solid ${DOPA.borderStrong}`,
                  backgroundColor: DOPA.surfaceSoft,
                  color: DOPA.text,
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  outline: 'none',
                  boxSizing: 'border-box',
                  marginBottom: 10,
                }}
              />

              {/* Categoria + Tempo */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 5, flex: '1 1 150px' }}>
                  {[
                    { id: 'pessoal', label: 'Pessoal', Icon: Home, color: DOPA.green, bg: DOPA.greenSoft },
                    { id: 'trabalho', label: 'Trabalho', Icon: Briefcase, color: DOPA.sky, bg: '#EFF6FF' },
                  ].map(({ id, label, Icon, color, bg }) => {
                    const active = categoria === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setCategoria(id)}
                        style={{
                          flex: 1,
                          padding: '8px 8px',
                          borderRadius: 11,
                          border: `1px solid ${active ? color : DOPA.border}`,
                          backgroundColor: active ? bg : '#FFFFFF',
                          color: active ? color : DOPA.muted,
                          fontSize: '0.73rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                        }}
                      >
                        <Icon size={13} color={color} /> {label}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: 5, flex: '1 1 150px' }}>
                  {[2, 5, 10].map((m) => {
                    const meta = EFFORT_META[m];
                    const active = minutos === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMinutos(m)}
                        style={{
                          flex: 1,
                          padding: '8px 6px',
                          borderRadius: 11,
                          border: `1px solid ${active ? meta.color : DOPA.border}`,
                          backgroundColor: active ? meta.bg : '#FFFFFF',
                          color: active ? meta.color : DOPA.muted,
                          fontSize: '0.73rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={!titulo.trim() || salvando}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 14,
                  border: 'none',
                  background: !titulo.trim() || salvando
                    ? '#E5ECE8'
                    : 'linear-gradient(135deg, #2E9B5F 0%, #228B53 100%)',
                  color: !titulo.trim() || salvando ? DOPA.muted : '#FFFFFF',
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  cursor: !titulo.trim() || salvando ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Plus size={16} strokeWidth={2.8} />
                {salvando ? 'Sorteando número...' : 'Sortear número e adicionar à roleta'}
              </button>
            </form>

            {/* PACOTES DE IDEIAS PRONTAS */}
            <div style={{
              backgroundColor: '#FFFFFF',
              border: `1px solid ${DOPA.border}`,
              borderRadius: 20,
              overflow: 'hidden',
            }}>
              <button
                type="button"
                onClick={() => setShowPacks((s) => !s)}
                style={{
                  width: '100%',
                  padding: '13px 15px',
                  background: 'none',
                  border: 'none',
                  color: DOPA.textSecondary,
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={14} color={DOPA.green} />
                  Ideias prontas para encher a roleta
                </span>
                {packsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>

              {packsOpen && (
                <div style={{ padding: '0 14px 14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {STARTER_PACKS.map((pack) => (
                    <div
                      key={pack.id}
                      style={{
                        padding: '12px',
                        borderRadius: 15,
                        backgroundColor: DOPA.surfaceSoft,
                        border: `1px solid ${DOPA.border}`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div>
                        <span style={{
                          fontSize: '0.62rem', fontWeight: 800, textTransform: 'uppercase',
                          letterSpacing: '0.5px', color: pack.accent, display: 'block', marginBottom: 3,
                        }}>
                          {pack.items.length} micro-tarefas
                        </span>
                        <div style={{ fontSize: '0.82rem', fontWeight: 800, color: DOPA.text, lineHeight: 1.25 }}>
                          {pack.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(carregandoPack)}
                        onClick={() => handleLoadPack(pack)}
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: 10,
                          border: `1px solid ${pack.accent}55`,
                          backgroundColor: pack.bg,
                          color: pack.accent,
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          cursor: carregandoPack ? 'wait' : 'pointer',
                        }}
                      >
                        {carregandoPack === pack.id ? 'Numerando...' : '+ Carregar pacote'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== ABA 2: CONCLUÍDAS & FILA ==================== */}
        {tab === 'tarefas' && (
          <div style={{ animation: 'dopaFadeUp 0.25s ease', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* CONCLUÍDAS HOJE */}
            <section>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ fontSize: '0.9rem', fontWeight: 800, color: DOPA.greenDark, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={16} color={DOPA.green} /> Concluídas hoje ({concluidasHoje.length})
                </h2>
              </div>

              {concluidasHoje.length === 0 ? (
                <div style={{
                  padding: '22px 16px',
                  borderRadius: 18,
                  backgroundColor: '#FFFFFF',
                  border: `1px dashed ${DOPA.borderStrong}`,
                  textAlign: 'center',
                  color: DOPA.muted,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                }}>
                  Nenhuma micro-tarefa finalizada hoje ainda. Gire a roleta para começar!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {concluidasHoje.map((t) => {
                    const eff = EFFORT_META[t.minutos] || EFFORT_META[5];
                    return (
                      <div
                        key={t.id}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 16,
                          backgroundColor: '#FFFFFF',
                          border: `1px solid ${DOPA.greenBorder}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <span style={{
                            padding: '4px 8px', borderRadius: 9,
                            backgroundColor: DOPA.greenSoft, color: DOPA.greenDark,
                            fontSize: '0.72rem', fontWeight: 900, flexShrink: 0,
                          }}>
                            #{String(t.numero).padStart(2, '0')}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{
                              fontSize: '0.84rem', fontWeight: 700, color: DOPA.text,
                              textDecoration: 'line-through', textDecorationColor: DOPA.green,
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                              {t.titulo}
                            </div>
                            <div style={{ fontSize: '0.68rem', color: DOPA.muted, fontWeight: 600, marginTop: 2 }}>
                              {t.categoria === 'trabalho' ? 'Trabalho' : 'Pessoal'} · {eff.label} · às {formatHour(t.concluida_em)}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removerTarefa(t.id)}
                          aria-label="Apagar registro"
                          style={{
                            background: 'none', border: 'none', color: DOPA.hint,
                            cursor: 'pointer', padding: 6, flexShrink: 0,
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* ATIVAS NA ROLETA */}
            <section>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ fontSize: '0.9rem', fontWeight: 800, color: DOPA.text }}>
                  Na roleta agora ({pendentes.length})
                </h2>

                <button
                  type="button"
                  onClick={() => setModoMisterio((m) => !m)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 10,
                    border: `1px solid ${DOPA.borderStrong}`,
                    backgroundColor: modoMisterio ? DOPA.greenSoft : '#FFFFFF',
                    color: modoMisterio ? DOPA.greenDark : DOPA.muted,
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  {modoMisterio ? <EyeOff size={13} /> : <Eye size={13} />}
                  {modoMisterio ? 'Nomes ocultos' : 'Ocultar nomes'}
                </button>
              </div>

              {pendentes.length === 0 ? (
                <div style={{
                  padding: '22px 16px',
                  borderRadius: 18,
                  backgroundColor: '#FFFFFF',
                  border: `1px dashed ${DOPA.borderStrong}`,
                  textAlign: 'center',
                  color: DOPA.muted,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                }}>
                  Sua roleta está vazia. Volte para a aba Roleta para adicionar micro-tarefas ou carregar um pacote!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {pendentes.map((t) => {
                    const eff = EFFORT_META[t.minutos] || EFFORT_META[5];
                    return (
                      <div
                        key={t.id}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 16,
                          backgroundColor: '#FFFFFF',
                          border: `1px solid ${DOPA.border}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <span style={{
                            padding: '5px 9px', borderRadius: 10,
                            backgroundColor: DOPA.greenSoft,
                            border: `1px solid ${DOPA.greenBorder}`,
                            color: DOPA.greenDark, fontSize: '0.76rem', fontWeight: 900, flexShrink: 0,
                          }}>
                            #{String(t.numero).padStart(2, '0')}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{
                              fontSize: '0.84rem',
                              fontWeight: 700,
                              color: modoMisterio ? DOPA.muted : DOPA.text,
                              fontStyle: modoMisterio ? 'italic' : 'normal',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}>
                              {modoMisterio ? 'Micro-tarefa misteriosa' : t.titulo}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                              <span style={{ fontSize: '0.66rem', color: DOPA.muted, fontWeight: 600 }}>
                                {t.categoria === 'trabalho' ? 'Trabalho' : 'Pessoal'}
                              </span>
                              <span style={{
                                fontSize: '0.64rem', fontWeight: 800, padding: '1px 7px', borderRadius: 99,
                                backgroundColor: eff.bg, color: eff.color,
                              }}>
                                {eff.label}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removerTarefa(t.id)}
                          aria-label="Remover da roleta"
                          style={{
                            backgroundColor: '#FEF2F2',
                            border: '1px solid #FECACA',
                            borderRadius: 9,
                            color: '#DC2626',
                            cursor: 'pointer',
                            padding: 7,
                            display: 'flex',
                            flexShrink: 0,
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
