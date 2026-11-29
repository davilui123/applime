import { useState, useMemo } from 'react';
import {
  ArrowLeft, Zap, Dumbbell, GraduationCap, BookOpen, CheckCircle2,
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

  // Form rápido
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState('pessoal');
  const [minutos, setMinutos] = useState(5);
  const [salvando, setSalvando] = useState(false);
  const [carregandoPack, setCarregandoPack] = useState(null);
  const [showPacks, setShowPacks] = useState(false);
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
      showToast(`Número misterioso #${String(created.numero).padStart(2, '0')} entrou na roleta!`);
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

  const pillarsList = [
    {
      key: 'treinuu',
      name: 'Treinuu',
      verb: 'Treinou',
      done: pilares.treinuu.done,
      status: pilares.treinuu.status,
      color: '#14B8A6',
      bg: 'rgba(20, 184, 166, 0.14)',
      border: 'rgba(20, 184, 166, 0.35)',
      Icon: Dumbbell,
      appTarget: 'treinuu',
    },
    {
      key: 'intelme',
      name: 'IntelMe',
      verb: 'Aprendeu',
      done: pilares.intelme.done,
      status: pilares.intelme.status,
      color: '#38BDF8',
      bg: 'rgba(56, 189, 248, 0.14)',
      border: 'rgba(56, 189, 248, 0.35)',
      Icon: GraduationCap,
      appTarget: 'intelme',
    },
    {
      key: 'ibread',
      name: 'IBRead',
      verb: 'Leu',
      done: pilares.ibread.done,
      status: pilares.ibread.status,
      color: '#A78BFA',
      bg: 'rgba(167, 139, 250, 0.14)',
      border: 'rgba(167, 139, 250, 0.35)',
      Icon: BookOpen,
      appTarget: null,
    },
    {
      key: 'micro',
      name: 'Roleta',
      verb: 'Micro-vitórias',
      done: concluidasHoje.length > 0,
      status: concluidasHoje.length > 0
        ? `${concluidasHoje.length} feita${concluidasHoje.length > 1 ? 's' : ''} hoje`
        : `${pendentes.length} na roleta`,
      color: '#EC4899',
      bg: 'rgba(236, 72, 153, 0.14)',
      border: 'rgba(236, 72, 153, 0.35)',
      Icon: Sparkles,
      appTarget: null,
    },
  ];

  const packsOpen = showPacks || (!loading && pendentes.length === 0);

  return (
    <div style={{
      minHeight: '100vh',
      background: DOPA.bgGradient,
      backgroundColor: DOPA.bg,
      color: DOPA.text,
      paddingBottom: 48,
    }}>
      <style>{DOPA_CSS + `
        @keyframes dopaPilePulse {
          0% { transform: scale(1); box-shadow: 0 0 0 rgba(16, 185, 129, 0); }
          45% { transform: scale(1.14); box-shadow: 0 0 22px rgba(16, 185, 129, 0.65); }
          100% { transform: scale(1); box-shadow: 0 0 0 rgba(16, 185, 129, 0); }
        }
      `}</style>

      {/* TOPBAR STICKY GLASS */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        backdropFilter: 'blur(18px)',
        backgroundColor: 'rgba(9, 11, 20, 0.78)',
        borderBottom: `1px solid ${DOPA.border}`,
      }}>
        <div style={{
          maxWidth: 450,
          margin: '0 auto',
          padding: '12px 16px',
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
                border: `1px solid ${DOPA.borderStrong}`,
                background: 'rgba(255,255,255,0.05)',
                color: DOPA.text,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={16} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <div style={{
                width: 30,
                height: 30,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(236, 72, 153, 0.45)',
              }}>
                <Zap size={16} color="#fff" fill="#fff" />
              </div>
              <div>
                <h1 style={{ fontSize: '1.08rem', fontWeight: 900, letterSpacing: '-0.3px', lineHeight: 1.05 }}>
                  Dopa
                </h1>
                <span style={{ fontSize: '0.62rem', color: DOPA.muted, fontWeight: 700, letterSpacing: '0.4px' }}>
                  ROLETA DE DOPAMINA
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={() => setTab('tarefas')}
              style={{
                padding: '5px 10px',
                borderRadius: 99,
                border: `1px solid ${concluidasHoje.length > 0 ? 'rgba(16, 185, 129, 0.45)' : DOPA.border}`,
                background: concluidasHoje.length > 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255,255,255,0.04)',
                color: concluidasHoje.length > 0 ? '#34D399' : DOPA.muted,
                fontSize: '0.72rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                animation: pilePulse ? 'dopaPilePulse 0.8s ease' : undefined,
              }}
            >
              <CheckCircle2 size={13} />
              {concluidasHoje.length} hoje
            </button>

            <span style={{
              padding: '5px 10px',
              borderRadius: 99,
              background: 'linear-gradient(135deg, rgba(236,72,153,0.22), rgba(139,92,246,0.22))',
              border: '1px solid rgba(236, 72, 153, 0.4)',
              color: '#F9A8D4',
              fontSize: '0.72rem',
              fontWeight: 900,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
            }}>
              <Zap size={12} fill="#F472B6" color="#F472B6" />
              {dopaScore}%
            </span>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: 450, margin: '0 auto', padding: '16px 16px 0' }}>
        {/* PAINEL DE DOPAMINA DE HOJE (SINCRONIZADO COM TREINUU + INTELME + IBREAD) */}
        <section style={{
          background: DOPA.surface,
          backdropFilter: 'blur(16px)',
          border: `1px solid ${DOPA.border}`,
          borderRadius: 22,
          padding: '14px 14px 13px',
          marginBottom: 16,
          boxShadow: '0 14px 36px rgba(0,0,0,0.32)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: DOPA.textSecondary, letterSpacing: '0.4px', textTransform: 'uppercase' }}>
                Dopamina de Hoje
              </span>
              <button
                type="button"
                onClick={recarregar}
                aria-label="Atualizar pilares"
                style={{
                  background: 'none', border: 'none', color: DOPA.hint, cursor: 'pointer',
                  display: 'inline-flex', padding: 2,
                }}
              >
                <RefreshCw size={12} />
              </button>
            </div>
            <span style={{ fontSize: '0.74rem', fontWeight: 900, color: dopaScore >= 75 ? '#34D399' : '#F472B6' }}>
              {dopaScore === 100
                ? 'Dia épico · 100%'
                : dopaScore >= 50
                  ? `Em ritmo · ${dopaScore}%`
                  : `${dopaScore}% carregado`}
            </span>
          </div>

          {/* Barra luminosa */}
          <div style={{
            height: 7,
            borderRadius: 99,
            background: 'rgba(255,255,255,0.07)',
            overflow: 'hidden',
            marginBottom: 12,
          }}>
            <div style={{
              height: '100%',
              width: `${Math.max(4, dopaScore)}%`,
              borderRadius: 99,
              background: 'linear-gradient(90deg, #EC4899 0%, #8B5CF6 52%, #10B981 100%)',
              boxShadow: '0 0 14px rgba(236, 72, 153, 0.55)',
              transition: 'width 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
            }} />
          </div>

          {/* 4 Pilares conectados ao banco real */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {pillarsList.map(({ key, name, verb, done, status, color, bg, border, Icon, appTarget }) => {
              const clickable = Boolean(appTarget && onNavigateApp);
              return (
                <div
                  key={key}
                  onClick={clickable ? () => onNavigateApp(appTarget) : undefined}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 14,
                    background: done ? bg : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${done ? border : DOPA.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    cursor: clickable ? 'pointer' : 'default',
                    transition: 'border-color 0.2s ease, background 0.2s ease',
                  }}
                >
                  <div style={{
                    width: 30,
                    height: 30,
                    borderRadius: 10,
                    background: done ? color : 'rgba(255,255,255,0.06)',
                    color: done ? '#090B14' : color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <Icon size={15} strokeWidth={2.4} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: DOPA.text }}>
                        {name}
                      </span>
                      {done && <CheckCircle2 size={12} color={color} />}
                    </div>
                    <div style={{
                      fontSize: '0.64rem',
                      fontWeight: 600,
                      color: done ? color : DOPA.muted,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}>
                      {done ? `${verb} · ${status}` : status}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SEGMENTED TABS: ROLETA vs TAREFAS */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 6,
          padding: 5,
          borderRadius: 16,
          background: 'rgba(17, 22, 38, 0.85)',
          border: `1px solid ${DOPA.border}`,
          marginBottom: 16,
        }}>
          <button
            type="button"
            onClick={() => setTab('roleta')}
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              border: 'none',
              background: tab === 'roleta'
                ? 'linear-gradient(135deg, rgba(236,72,153,0.9), rgba(139,92,246,0.9))'
                : 'transparent',
              color: tab === 'roleta' ? '#fff' : DOPA.muted,
              fontSize: '0.82rem',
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
              padding: '10px 12px',
              borderRadius: 12,
              border: 'none',
              background: tab === 'tarefas'
                ? 'linear-gradient(135deg, rgba(236,72,153,0.9), rgba(139,92,246,0.9))'
                : 'transparent',
              color: tab === 'tarefas' ? '#fff' : DOPA.muted,
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <ListChecks size={15} />
            Concluídas & Fila
          </button>
        </div>

        {/* TOAST DE FEEDBACK */}
        {toast && (
          <div style={{
            marginBottom: 14,
            padding: '10px 14px',
            borderRadius: 14,
            background: 'linear-gradient(135deg, rgba(236,72,153,0.2), rgba(139,92,246,0.22))',
            border: '1px solid rgba(236, 72, 153, 0.45)',
            color: '#FDF2F8',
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
            <div style={{ display: 'flex', gap: 7, marginBottom: 16 }}>
              {[
                { id: 'todas', label: `Todas (${pendentes.length})` },
                { id: 'pessoal', label: `Pessoal (${countPessoal})`, Icon: Home, color: DOPA.pink },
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
                      border: `1px solid ${active ? 'rgba(236,72,153,0.55)' : DOPA.border}`,
                      background: active ? 'rgba(236,72,153,0.16)' : 'rgba(255,255,255,0.03)',
                      color: active ? '#fff' : DOPA.muted,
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
                    {FIcon && <FIcon size={12} color={active ? '#fff' : f.color} />}
                    {f.label}
                  </button>
                );
              })}
            </div>

            {/* PALCO PRINCIPAL: CARD SORTEADO OU ROLETA NUMÉRICA */}
            <div style={{ marginBottom: 20 }}>
              {drawnTask ? (
                <DrawnTaskCard
                  task={drawnTask}
                  onComplete={handleCompleteDrawn}
                  onReturn={() => setDrawnTask(null)}
                />
              ) : (
                <div style={{
                  background: DOPA.surface,
                  backdropFilter: 'blur(16px)',
                  border: `1px solid ${DOPA.border}`,
                  borderRadius: 26,
                  padding: '20px 16px 18px',
                  boxShadow: '0 18px 46px rgba(0,0,0,0.38)',
                }}>
                  <div style={{ textAlign: 'center', marginBottom: 12 }}>
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      letterSpacing: '0.8px',
                      textTransform: 'uppercase',
                      color: '#F472B6',
                    }}>
                      Números misteriosos · Sem spoiler
                    </span>
                  </div>
                  <NumericRoulette
                    tasks={filteredPending}
                    onDrawn={(task) => setDrawnTask(task)}
                  />
                </div>
              )}
            </div>

            {/* PILHA VISUAL DE CONCLUÍDAS HOJE */}
            {concluidasHoje.length > 0 && (
              <div style={{
                marginBottom: 18,
                padding: '13px 14px',
                borderRadius: 20,
                background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.14) 0%, rgba(17, 22, 38, 0.85) 100%)',
                border: '1px solid rgba(16, 185, 129, 0.32)',
                animation: pilePulse ? 'dopaPilePulse 0.8s ease' : undefined,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }}>
                  <span style={{
                    fontSize: '0.76rem', fontWeight: 900, color: '#34D399',
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                  }}>
                    <CheckCircle2 size={14} /> Pilha de Concluídas hoje ({concluidasHoje.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('tarefas')}
                    style={{
                      background: 'none', border: 'none', color: '#6EE7B7',
                      fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    Ver tudo
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {concluidasHoje.slice(0, 6).map((t) => (
                    <span
                      key={t.id}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 99,
                        background: 'rgba(16, 185, 129, 0.18)',
                        border: '1px solid rgba(16, 185, 129, 0.35)',
                        color: '#ECFDF5',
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

            {/* ADICIONAR NOVA MICRO-TAREFA À ROLETA */}
            <form
              onSubmit={handleAddTask}
              style={{
                background: DOPA.surface,
                backdropFilter: 'blur(16px)',
                border: `1px solid ${DOPA.border}`,
                borderRadius: 22,
                padding: '16px',
                marginBottom: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 900, color: DOPA.text }}>
                  Nova micro-tarefa na roleta
                </span>
                <span style={{ fontSize: '0.66rem', color: DOPA.muted, fontWeight: 700 }}>
                  Ganha número aleatório
                </span>
              </div>

              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex: Responder aquela mensagem ou arrumar a mesa..."
                maxLength={120}
                style={{
                  width: '100%',
                  padding: '12px 13px',
                  borderRadius: 13,
                  border: `1px solid ${DOPA.borderStrong}`,
                  background: 'rgba(9, 11, 20, 0.72)',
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
                    { id: 'pessoal', label: 'Pessoal', Icon: Home, color: DOPA.pink },
                    { id: 'trabalho', label: 'Trabalho', Icon: Briefcase, color: DOPA.sky },
                  ].map(({ id, label, Icon, color }) => {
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
                          background: active ? `${color}22` : 'rgba(255,255,255,0.03)',
                          color: active ? '#fff' : DOPA.muted,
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
                          background: active ? meta.bg : 'rgba(255,255,255,0.03)',
                          color: active ? meta.color : DOPA.muted,
                          fontSize: '0.73rem',
                          fontWeight: 900,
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
                    ? 'rgba(255,255,255,0.07)'
                    : 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)',
                  color: !titulo.trim() || salvando ? DOPA.hint : '#fff',
                  fontSize: '0.84rem',
                  fontWeight: 900,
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
              background: 'rgba(17, 22, 38, 0.58)',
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
                  <Sparkles size={14} color="#F472B6" />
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
                        background: 'rgba(9, 11, 20, 0.65)',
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
                          border: `1px solid ${pack.accent}66`,
                          background: `${pack.accent}20`,
                          color: '#fff',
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
                <h2 style={{ fontSize: '0.92rem', fontWeight: 900, color: '#34D399', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={16} /> Concluídas hoje ({concluidasHoje.length})
                </h2>
              </div>

              {concluidasHoje.length === 0 ? (
                <div style={{
                  padding: '22px 16px',
                  borderRadius: 18,
                  background: DOPA.surface,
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
                          background: 'rgba(16, 185, 129, 0.1)',
                          border: '1px solid rgba(16, 185, 129, 0.28)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <span style={{
                            padding: '4px 8px', borderRadius: 9,
                            background: 'rgba(16, 185, 129, 0.22)', color: '#6EE7B7',
                            fontSize: '0.72rem', fontWeight: 900, flexShrink: 0,
                          }}>
                            #{String(t.numero).padStart(2, '0')}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{
                              fontSize: '0.84rem', fontWeight: 800, color: '#ECFDF5',
                              textDecoration: 'line-through', textDecorationColor: 'rgba(52,211,153,0.6)',
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                              {t.titulo}
                            </div>
                            <div style={{ fontSize: '0.68rem', color: '#6EE7B7', fontWeight: 600, marginTop: 2 }}>
                              {t.categoria === 'trabalho' ? 'Trabalho' : 'Pessoal'} · {eff.label} · às {formatHour(t.concluida_em)}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removerTarefa(t.id)}
                          aria-label="Apagar registro"
                          style={{
                            background: 'none', border: 'none', color: 'rgba(148, 163, 184, 0.6)',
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
                <h2 style={{ fontSize: '0.92rem', fontWeight: 900, color: DOPA.text }}>
                  Na roleta agora ({pendentes.length})
                </h2>

                <button
                  type="button"
                  onClick={() => setModoMisterio((m) => !m)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 10,
                    border: `1px solid ${DOPA.borderStrong}`,
                    background: modoMisterio ? 'rgba(139, 92, 246, 0.22)' : 'rgba(255,255,255,0.04)',
                    color: modoMisterio ? '#DDD6FE' : DOPA.muted,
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
                  background: DOPA.surface,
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
                          background: DOPA.surface,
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
                            background: 'linear-gradient(135deg, rgba(236,72,153,0.28), rgba(139,92,246,0.28))',
                            border: '1px solid rgba(236,72,153,0.4)',
                            color: '#FDF2F8', fontSize: '0.76rem', fontWeight: 900, flexShrink: 0,
                          }}>
                            #{String(t.numero).padStart(2, '0')}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{
                              fontSize: '0.84rem',
                              fontWeight: 800,
                              color: modoMisterio ? DOPA.muted : DOPA.text,
                              fontStyle: modoMisterio ? 'italic' : 'normal',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}>
                              {modoMisterio ? 'Micro-tarefa misteriosa' : t.titulo}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                              <span style={{ fontSize: '0.66rem', color: DOPA.muted, fontWeight: 700 }}>
                                {t.categoria === 'trabalho' ? 'Trabalho' : 'Pessoal'}
                              </span>
                              <span style={{
                                fontSize: '0.64rem', fontWeight: 800, padding: '1px 7px', borderRadius: 99,
                                background: eff.bg, color: eff.color,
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
                            background: 'rgba(244, 63, 94, 0.1)',
                            border: '1px solid rgba(244, 63, 94, 0.22)',
                            borderRadius: 9,
                            color: '#FDA4AF',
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
