import { useState, useMemo, useEffect, useRef } from 'react';
import {
  ArrowLeft, Flame, Zap, Trophy, Layers, RotateCcw, ClipboardCheck,
  Check, Lock, Play, Calendar, Shield, Sparkles, BookOpen, Calculator, Cpu,
  Clock, CheckCircle2, Award, Volume2, VolumeX, Timer, FileText, Globe,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useIntelMeData } from './hooks/useIntelMeData';
import { THEME, INTELME_CSS, getLeagueInfo, daysUntil } from './lib/theme';
import { isSoundEnabled, setSoundEnabled, playFanfare } from './lib/sound';
import LessonPlayer from './components/LessonPlayer';
import LeagueTab from './components/LeagueTab';
import SimuladoRunner from './components/SimuladoRunner';
import SpeedSprint from './components/SpeedSprint';
import DiscursivaTab from './components/DiscursivaTab';

const DISC_ICONS = {
  shield: Shield,
  sparkles: Sparkles,
  book: BookOpen,
  calculator: Calculator,
  cpu: Cpu,
};

const BLOCO_LABEL = {
  basicos: 'Básicos',
  complementares: 'Complementares',
  especificos: 'Específicos',
};

export default function IntelMe({ onBack, user: propUser }) {
  const { user: authUser } = useAuth();
  const user = propUser ?? authUser;

  const {
    loading, erro, concursos, disciplinas, modulos, atividades,
    perfil, progressoModulos, atividadeHoje, streak, srsCards, srsVencidos, simulados,
    discursivas, redacoes, shieldSavedNotice, dismissShieldNotice,
    recarregar, registrarAtividade, registrarSRS, concluirModulo, salvarSimulado, salvarRedacao, atualizarMetas, comprarEscudo, selecionarConcurso,
  } = useIntelMeData(user);

  const [tab, setTab] = useState('trilhas'); // trilhas | revisao | simulado | liga
  const [selectedDiscId, setSelectedDiscId] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [runningSimulado, setRunningSimulado] = useState(null); // array of selected items | null
  const [runningSprint, setRunningSprint] = useState(null); // array of items | null
  const [simuladoSize, setSimuladoSize] = useState(15);
  const [soundOn, setSoundOn] = useState(isSoundEnabled);
  const [goalToast, setGoalToast] = useState(false);
  const prevGoalMetRef = useRef(false);

  const concursoAtivo = useMemo(() => {
    if (!concursos.length) return null;
    return concursos.find((c) => c.id === perfil?.concurso_ativo_id) || concursos[0];
  }, [concursos, perfil]);

  const disciplinasDoConcurso = useMemo(
    () => disciplinas.filter((d) => d.concurso_id === concursoAtivo?.id),
    [disciplinas, concursoAtivo]
  );

  const isConcurso = (concursoAtivo?.categoria || 'concurso') === 'concurso';

  const discursivasDoConcurso = useMemo(
    () => discursivas.filter((d) => d.concurso_id === concursoAtivo?.id),
    [discursivas, concursoAtivo]
  );

  const redacoesDoConcurso = useMemo(
    () => redacoes.filter((r) => r.concurso_id === concursoAtivo?.id),
    [redacoes, concursoAtivo]
  );

  const srsVencidosDoCurso = useMemo(
    () => srsVencidos.filter((c) => c.concurso_id === concursoAtivo?.id),
    [srsVencidos, concursoAtivo]
  );

  useEffect(() => {
    if (disciplinasDoConcurso.length > 0 && !disciplinasDoConcurso.some((d) => d.id === selectedDiscId)) {
      setSelectedDiscId(disciplinasDoConcurso[0].id);
    }
  }, [disciplinasDoConcurso, selectedDiscId]);

  async function handleSwitchCourse(courseId) {
    if (courseId === concursoAtivo?.id) return;
    setSelectedDiscId(null);
    setTab('trilhas');
    await selecionarConcurso(courseId);
  }

  const discAtiva = useMemo(
    () => disciplinasDoConcurso.find((d) => d.id === selectedDiscId) || disciplinasDoConcurso[0] || null,
    [disciplinasDoConcurso, selectedDiscId]
  );

  const completedSet = useMemo(
    () => new Set(progressoModulos.filter((p) => p.concluido).map((p) => p.modulo_id)),
    [progressoModulos]
  );

  // Progresso real do edital inteiro
  const modulosDoConcurso = useMemo(
    () => modulos.filter((m) => m.concurso_id === concursoAtivo?.id),
    [modulos, concursoAtivo]
  );
  const totalModulosConcurso = modulosDoConcurso.length;
  const concluidosConcurso = modulosDoConcurso.filter((m) => completedSet.has(m.id)).length;
  const pctEdital = totalModulosConcurso > 0 ? Math.round((concluidosConcurso / totalModulosConcurso) * 100) : 0;

  // Módulos da trilha (disciplina) selecionada com status progressivo
  const modulosDaTrilha = useMemo(() => {
    const list = modulos.filter((m) => m.disciplina_id === discAtiva?.id);
    let currentAssigned = false;
    return list.map((m) => {
      if (completedSet.has(m.id)) return { ...m, status: 'completed' };
      if (!currentAssigned) {
        currentAssigned = true;
        return { ...m, status: 'current' };
      }
      return { ...m, status: 'locked' };
    });
  }, [modulos, discAtiva, completedSet]);

  const quadrixPool = useMemo(
    () => atividades.filter((a) => a.concurso_id === concursoAtivo?.id && a.tipo === 'quadrix'),
    [atividades, concursoAtivo]
  );

  const league = getLeagueInfo(perfil?.liga_nivel || 1);
  const diasProva = daysUntil(concursoAtivo?.data_prova);
  const userName = user?.user_metadata?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Você';

  // Metas diárias da Ofensiva
  const metaQ = perfil?.meta_questoes_diaria || 5;
  const metaM = perfil?.meta_minutos_diaria || 5;
  const qHoje = atividadeHoje?.questoes_respondidas || 0;
  const minHoje = Math.floor((atividadeHoje?.segundos_estudo || 0) / 60);
  const pctQ = Math.min(100, Math.round((qHoje / metaQ) * 100));
  const pctM = Math.min(100, Math.round((((atividadeHoje?.segundos_estudo || 0) / (metaM * 60)) * 100)));
  const ofensivaHojeOk = Boolean(atividadeHoje?.meta_batida);

  useEffect(() => {
    if (!loading && ofensivaHojeOk && !prevGoalMetRef.current) {
      prevGoalMetRef.current = true;
      setGoalToast(true);
      playFanfare();
      const t = setTimeout(() => setGoalToast(false), 4500);
      return () => clearTimeout(t);
    }
    if (!loading && ofensivaHojeOk) {
      prevGoalMetRef.current = true;
    }
  }, [loading, ofensivaHojeOk]);

  function handleToggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  }

  // Sorteia itens Quadrix priorizando os não vistos ou errados recentemente (anti-repetição)
  function pickSmartQuadrix(limit) {
    const srsMap = new Map(srsCards.map((c) => [c.atividade_id, c]));
    const prioritized = [...quadrixPool].sort((a, b) => {
      const ca = srsMap.get(a.id);
      const cb = srsMap.get(b.id);
      const scoreA = ca ? ca.nivel_dominio - ca.erros * 0.5 : -1;
      const scoreB = cb ? cb.nivel_dominio - cb.erros * 0.5 : -1;
      if (scoreA !== scoreB) return scoreA - scoreB;
      return Math.random() - 0.5;
    });
    return prioritized.slice(0, limit).sort(() => Math.random() - 0.5);
  }

  function startSpeedSprint() {
    const items = pickSmartQuadrix(Math.min(40, quadrixPool.length));
    if (!items.length) return;
    setRunningSprint(items);
  }

  function startSimulado() {
    const limit = simuladoSize === 'all' ? quadrixPool.length : Math.min(simuladoSize, quadrixPool.length);
    const items = pickSmartQuadrix(limit);
    if (!items.length) return;
    setRunningSimulado(items);
  }

  function startModule(mod) {
    const items = atividades.filter((a) => a.modulo_id === mod.id);
    if (!items.length) return;
    setActiveLesson({
      title: mod.nome,
      accent: discAtiva?.cor || THEME.indigo,
      items,
      baseXp: mod.xp_recompensa || 60,
      moduloId: mod.id,
      concursoId: concursoAtivo.id,
    });
  }

  function startReviewSprint() {
    const dueIds = new Set(srsVencidosDoCurso.map((c) => c.atividade_id));
    let pool = atividades.filter((a) => dueIds.has(a.id));
    if (!pool.length) {
      // Fallback: revisão rápida de atividades do curso ativo
      pool = atividades.filter((a) => a.concurso_id === concursoAtivo?.id).sort(() => Math.random() - 0.5).slice(0, 6);
    }
    if (!pool.length) return;
    setActiveLesson({
      title: dueIds.size > 0 ? 'Sprint de Revisão (SRS)' : 'Revisão Relâmpago',
      accent: concursoAtivo?.cor || THEME.emerald,
      items: pool.slice(0, 8),
      baseXp: 50,
      moduloId: null,
      concursoId: concursoAtivo.id,
    });
  }

  async function handleFinishLesson({ xp, questoes, certas, segundos, precisao }) {
    if (activeLesson?.moduloId) {
      await concluirModulo(activeLesson.moduloId, activeLesson.concursoId, precisao);
    }
    await registrarAtividade({ questoes, certas, segundos, xp });
  }

  // Renderers full-screen (Lição ou Simulado)
  if (activeLesson) {
    return (
      <div style={{ minHeight: '100vh', background: THEME.bgGradient, backgroundColor: THEME.bg, color: THEME.text }}>
        <style>{INTELME_CSS}</style>
        <LessonPlayer
          title={activeLesson.title}
          accent={activeLesson.accent}
          items={activeLesson.items}
          baseXp={activeLesson.baseXp}
          concursoId={activeLesson.concursoId}
          onClose={() => setActiveLesson(null)}
          onAnswerSRS={registrarSRS}
          onFinish={handleFinishLesson}
        />
      </div>
    );
  }

  if (runningSprint && concursoAtivo) {
    return (
      <div style={{ minHeight: '100vh', background: THEME.bgGradient, backgroundColor: THEME.bg, color: THEME.text }}>
        <style>{INTELME_CSS}</style>
        <SpeedSprint
          items={runningSprint}
          concursoId={concursoAtivo.id}
          onAnswerSRS={registrarSRS}
          onFinish={async ({ xp, questoes, certas, segundos }) => {
            await registrarAtividade({ xp, questoes, certas, segundos });
          }}
          onClose={() => setRunningSprint(null)}
        />
      </div>
    );
  }

  if (runningSimulado && concursoAtivo) {
    return (
      <div style={{ minHeight: '100vh', background: THEME.bgGradient, backgroundColor: THEME.bg, color: THEME.text }}>
        <style>{INTELME_CSS}</style>
        <SimuladoRunner
          concurso={concursoAtivo}
          quadrixItems={runningSimulado}
          disciplinas={disciplinasDoConcurso}
          onErrorSRS={registrarSRS}
          onComplete={salvarSimulado}
          onCancel={() => setRunningSimulado(null)}
        />
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: THEME.bgGradient,
      backgroundColor: THEME.bg,
      color: THEME.text,
      paddingBottom: 92,
    }}>
      <style>{INTELME_CSS}</style>

      <div style={{ maxWidth: 440, margin: '0 auto', padding: '16px 16px 0' }}>
        {/* TOPBAR */}
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Voltar ao Hub"
                style={{
                  width: 36, height: 36, borderRadius: 12,
                  background: THEME.surface, border: `1px solid ${THEME.borderStrong}`,
                  color: THEME.textSecondary, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <img
              src="/logo-intelme.png"
              alt="IntelMe"
              style={{ width: 36, height: 36, borderRadius: 11, objectFit: 'cover', border: '1px solid rgba(56,189,248,0.28)' }}
            />
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 900, letterSpacing: '-0.3px', color: THEME.text }}>
                IntelMe
              </div>
              {concursoAtivo && (
                <div style={{ fontSize: '0.68rem', color: THEME.muted, fontWeight: 600 }}>
                  {concursoAtivo.nome} · {concursoAtivo.banca}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundOn ? 'Silenciar sons' : 'Ativar sons'}
              style={{
                width: 34, height: 34, borderRadius: 11,
                background: THEME.surface, border: `1px solid ${THEME.border}`,
                color: soundOn ? THEME.textSecondary : THEME.hint,
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 99,
              background: ofensivaHojeOk ? THEME.amberDim : 'rgba(255,255,255,0.04)',
              border: `1px solid ${ofensivaHojeOk ? 'rgba(251,191,36,0.35)' : THEME.border}`,
              color: ofensivaHojeOk ? THEME.amber : THEME.muted,
              fontSize: '0.76rem', fontWeight: 800,
            }}>
              <Flame size={14} /> {streak}
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 99,
              background: 'rgba(129, 140, 248, 0.14)', border: '1px solid rgba(129, 140, 248, 0.3)',
              color: THEME.indigo, fontSize: '0.76rem', fontWeight: 800,
            }}>
              <Zap size={13} /> {perfil?.xp_total || 0}
            </div>
          </div>
        </header>

        {shieldSavedNotice && (
          <div
            onClick={dismissShieldNotice}
            style={{
              marginBottom: 14, padding: '12px 14px', borderRadius: 16, cursor: 'pointer',
              background: 'linear-gradient(135deg, rgba(56,189,248,0.22), rgba(129,140,248,0.16))',
              border: '1px solid rgba(56,189,248,0.45)',
              display: 'flex', alignItems: 'center', gap: 10,
              animation: 'intelmePop 0.35s ease',
            }}
          >
            <Shield size={20} color={THEME.sky} style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.78rem', color: THEME.text, fontWeight: 700 }}>
              Escudo de Ofensiva ativado! Sua sequência de {streak} dias foi protegida.
            </div>
          </div>
        )}

        {goalToast && (
          <div style={{
            marginBottom: 14, padding: '12px 14px', borderRadius: 16,
            background: `linear-gradient(135deg, rgba(16,185,129,0.22), rgba(251,191,36,0.16))`,
            border: '1px solid rgba(52,211,153,0.45)',
            display: 'flex', alignItems: 'center', gap: 10,
            animation: 'intelmePop 0.35s ease',
          }}>
            <CheckCircle2 size={20} color={THEME.emerald} style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.8rem', color: THEME.text, fontWeight: 700 }}>
              Ofensiva diária batida! ({metaQ} questões + {metaM} min ativos)
            </div>
          </div>
        )}

        {/* LOADING / ERRO */}
        {loading && (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: THEME.muted, fontSize: '0.88rem' }}>
            Carregando trilha de estudos...
          </div>
        )}

        {!loading && erro && (
          <div style={{
            padding: 18, borderRadius: 18, background: THEME.roseDim,
            border: '1px solid rgba(251,113,133,0.3)', color: THEME.rose, fontSize: '0.82rem',
          }}>
            <div style={{ fontWeight: 800, marginBottom: 6 }}>Não foi possível carregar o IntelMe</div>
            <div style={{ marginBottom: 12 }}>{erro}</div>
            <button onClick={recarregar} style={{ padding: '8px 14px', borderRadius: 10, border: 'none', background: THEME.rose, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              Tentar novamente
            </button>
          </div>
        )}

        {!loading && !erro && concursoAtivo && (
          <>
            {/* SELETOR DE CURSOS (COREN ⇄ Mandarim) */}
            {concursos.length > 1 && (
              <div style={{
                display: 'flex', gap: 8, marginBottom: 14,
                background: 'rgba(255,255,255,0.03)', padding: 4, borderRadius: 16,
                border: `1px solid ${THEME.border}`,
              }}>
                {concursos.map((c) => {
                  const active = c.id === concursoAtivo.id;
                  const isIdioma = c.categoria === 'idioma';
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSwitchCourse(c.id)}
                      style={{
                        flex: 1, padding: '9px 10px', borderRadius: 12, cursor: 'pointer',
                        border: `1px solid ${active ? `${c.cor}66` : 'transparent'}`,
                        background: active ? `${c.cor}26` : 'transparent',
                        color: active ? THEME.text : THEME.muted,
                        fontSize: '0.8rem', fontWeight: 800,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        transition: 'all 0.18s ease',
                      }}
                    >
                      {isIdioma ? <Globe size={14} color={active ? c.cor : THEME.hint} /> : <Award size={14} color={active ? c.cor : THEME.hint} />}
                      <span>{c.nome}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* CARD DE OFENSIVA DIÁRIA (5 questões + 5 min) */}
            <div style={{
              background: THEME.surface, backdropFilter: 'blur(16px)',
              border: `1px solid ${ofensivaHojeOk ? 'rgba(52,211,153,0.35)' : THEME.borderStrong}`,
              borderRadius: 20, padding: '14px 16px', marginBottom: 16,
              boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  {ofensivaHojeOk ? <CheckCircle2 size={16} color={THEME.emerald} /> : <Flame size={16} color={THEME.amber} />}
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: ofensivaHojeOk ? THEME.emerald : THEME.text }}>
                    {ofensivaHojeOk ? 'Ofensiva de hoje garantida' : 'Meta diária da ofensiva'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 3,
                    fontSize: '0.68rem', fontWeight: 800, color: THEME.sky,
                    background: THEME.skyDim, padding: '3px 8px', borderRadius: 99,
                    border: '1px solid rgba(56,189,248,0.28)',
                  }}>
                    <Shield size={11} /> {perfil?.escudos_ofensiva || 0}
                  </span>
                  <span style={{
                    fontSize: '0.68rem', fontWeight: 700, color: league.color,
                    background: `${league.color}1A`, padding: '3px 9px', borderRadius: 99,
                    border: `1px solid ${league.color}33`,
                  }}>
                    {league.name}
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: THEME.muted, marginBottom: 5 }}>
                    <span>Questões</span>
                    <strong style={{ color: qHoje >= metaQ ? THEME.emerald : THEME.text }}>{qHoje}/{metaQ}</strong>
                  </div>
                  <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pctQ}%`, borderRadius: 99, background: qHoje >= metaQ ? THEME.emerald : THEME.sky, transition: 'width 0.4s ease' }} />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: THEME.muted, marginBottom: 5 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Clock size={11} /> Estudo</span>
                    <strong style={{ color: minHoje >= metaM ? THEME.emerald : THEME.text }}>{minHoje}/{metaM} min</strong>
                  </div>
                  <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pctM}%`, borderRadius: 99, background: minHoje >= metaM ? THEME.emerald : THEME.indigo, transition: 'width 0.4s ease' }} />
                  </div>
                </div>
              </div>
            </div>

            {/* ABA 1: TRILHAS DO CURSO */}
            {tab === 'trilhas' && (
              <div style={{ animation: 'intelmeFadeUp 0.25s ease' }}>
                {/* Card do Curso Ativo + % concluído */}
                <div style={{
                  background: `linear-gradient(135deg, ${concursoAtivo.cor}36 0%, rgba(17, 24, 39, 0.88) 75%)`,
                  border: `1px solid ${concursoAtivo.cor}55`,
                  borderRadius: 22, padding: '18px 18px 16px', marginBottom: 16,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: '0.66rem', fontWeight: 800, color: concursoAtivo.cor, textTransform: 'uppercase', letterSpacing: '1px' }}>
                        {isConcurso ? 'Certame Ativo' : 'Curso de Idioma'}
                      </div>
                      <h1 style={{ fontSize: '1.45rem', fontWeight: 900, color: THEME.text, letterSpacing: '-0.4px' }}>
                        {concursoAtivo.nome}
                      </h1>
                      <div style={{ fontSize: '0.76rem', color: THEME.textSecondary, marginTop: 1 }}>
                        {concursoAtivo.subtitulo}
                      </div>
                    </div>

                    {isConcurso && diasProva !== null ? (
                      <div style={{
                        padding: '7px 11px', borderRadius: 14,
                        background: 'rgba(9, 13, 22, 0.55)', border: `1px solid ${THEME.borderStrong}`,
                        textAlign: 'right',
                      }}>
                        <div style={{ fontSize: '0.95rem', fontWeight: 900, color: THEME.amber }}>{diasProva}d</div>
                        <div style={{ fontSize: '0.62rem', color: THEME.muted, display: 'flex', alignItems: 'center', gap: 3 }}>
                          <Calendar size={10} /> para prova
                        </div>
                      </div>
                    ) : (
                      <div style={{
                        padding: '7px 11px', borderRadius: 14,
                        background: 'rgba(9, 13, 22, 0.55)', border: `1px solid ${THEME.borderStrong}`,
                        textAlign: 'right',
                      }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 900, color: concursoAtivo.cor }}>{concursoAtivo.orgao}</div>
                        <div style={{ fontSize: '0.62rem', color: THEME.muted }}>zh-CN</div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1, height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.09)', overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', borderRadius: 99,
                        background: `linear-gradient(90deg, ${concursoAtivo.cor}, ${THEME.emerald})`,
                        width: `${pctEdital}%`, transition: 'width 0.5s ease',
                      }} />
                    </div>
                    <span style={{ fontSize: '0.74rem', fontWeight: 800, color: THEME.emerald }}>
                      {pctEdital}% {isConcurso ? 'do edital' : 'do curso'}
                    </span>
                  </div>
                </div>

                {/* Navegação horizontal de Trilhas dentro do COREN */}
                <div
                  className="intelme-hide-scroll"
                  style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 16 }}
                >
                  {disciplinasDoConcurso.map((d) => {
                    const Icon = DISC_ICONS[d.icone] || BookOpen;
                    const active = d.id === discAtiva?.id;
                    const modsD = modulos.filter((m) => m.disciplina_id === d.id);
                    const doneD = modsD.filter((m) => completedSet.has(m.id)).length;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedDiscId(d.id)}
                        style={{
                          flexShrink: 0, padding: '9px 13px', borderRadius: 14, cursor: 'pointer',
                          border: `1.5px solid ${active ? d.cor : THEME.border}`,
                          background: active ? `${d.cor}22` : THEME.surface,
                          color: active ? THEME.text : THEME.muted,
                          display: 'flex', alignItems: 'center', gap: 7,
                          fontSize: '0.78rem', fontWeight: 700, transition: 'all 0.16s ease',
                        }}
                      >
                        <Icon size={15} color={active ? d.cor : THEME.hint} />
                        <span>{d.nome}</span>
                        <span style={{
                          fontSize: '0.66rem', fontWeight: 800, padding: '1px 6px', borderRadius: 99,
                          background: 'rgba(255,255,255,0.07)', color: active ? d.cor : THEME.hint,
                        }}>
                          {doneD}/{modsD.length}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Cabeçalho da Trilha Selecionada */}
                {discAtiva && (
                  <div style={{
                    background: THEME.surface, backdropFilter: 'blur(14px)',
                    border: `1px solid ${THEME.border}`, borderRadius: 22, padding: '18px 16px 26px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{
                        fontSize: '0.66rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px',
                        color: discAtiva.cor,
                      }}>
                        Bloco: {BLOCO_LABEL[discAtiva.bloco] || discAtiva.bloco}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: THEME.muted }}>
                        {modulosDaTrilha.filter((m) => m.status === 'completed').length}/{modulosDaTrilha.length} concluídos
                      </span>
                    </div>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: THEME.text, marginBottom: 4 }}>
                      {discAtiva.nome}
                    </h2>
                    <p style={{ fontSize: '0.76rem', color: THEME.muted, lineHeight: 1.45, marginBottom: 24 }}>
                      {discAtiva.descricao}
                    </p>

                    {/* TRILHA EM ZIGUE-ZAGUE ESTILO DUOLINGO */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      {modulosDaTrilha.map((m, idx) => {
                        const offsetX = idx % 2 === 0 ? -42 : 42;
                        const isCheckpoint = m.tipo === 'checkpoint';
                        const isCompleted = m.status === 'completed';
                        const isCurrent = m.status === 'current';
                        const isLocked = m.status === 'locked';
                        const size = isCheckpoint ? 76 : 68;

                        return (
                          <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            {idx > 0 && (
                              <div style={{
                                width: 3, height: 28, borderRadius: 99,
                                background: isCompleted || isCurrent ? `${discAtiva.cor}66` : 'rgba(255,255,255,0.08)',
                              }} />
                            )}

                            <div style={{
                              transform: `translateX(${offsetX}px)`,
                              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7,
                            }}>
                              <button
                                type="button"
                                disabled={isLocked}
                                onClick={() => !isLocked && startModule(m)}
                                style={{
                                  width: size, height: size,
                                  borderRadius: isCheckpoint ? 22 : '50%',
                                  border: isCurrent
                                    ? `3px solid #fff`
                                    : isCompleted
                                      ? `2px solid ${discAtiva.cor}`
                                      : `2px solid ${THEME.borderStrong}`,
                                  background: isCurrent
                                    ? `linear-gradient(135deg, ${discAtiva.cor}, ${THEME.indigoSolid})`
                                    : isCompleted
                                      ? `${discAtiva.cor}26`
                                      : 'rgba(255,255,255,0.04)',
                                  color: isCurrent ? '#fff' : isCompleted ? discAtiva.cor : THEME.hint,
                                  cursor: isLocked ? 'not-allowed' : 'pointer',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  boxShadow: isCurrent ? `0 10px 28px ${discAtiva.cor}55` : 'none',
                                  animation: isCurrent ? 'intelmePulseRing 2.2s infinite' : undefined,
                                  transition: 'transform 0.15s ease',
                                }}
                              >
                                {isCompleted ? (
                                  <Check size={26} strokeWidth={3} />
                                ) : isLocked ? (
                                  <Lock size={22} />
                                ) : isCheckpoint ? (
                                  <Award size={28} />
                                ) : (
                                  <Play size={24} fill="currentColor" style={{ marginLeft: 3 }} />
                                )}
                              </button>

                              <div style={{ textAlign: 'center', maxWidth: 165 }}>
                                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: isLocked ? THEME.hint : THEME.text, lineHeight: 1.3 }}>
                                  {m.nome}
                                </div>
                                <div style={{ fontSize: '0.66rem', color: THEME.muted, marginTop: 2 }}>
                                  {m.subtitulo} · +{m.xp_recompensa} XP
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ABA 2: REVISÃO ESPAÇADA (SRS) + SWIPE SPRINT 45s (quando houver itens C/E) */}
            {tab === 'revisao' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, animation: 'intelmeFadeUp 0.25s ease' }}>
                {quadrixPool.length > 0 && (
                  <div style={{
                    background: `linear-gradient(145deg, rgba(251, 191, 36, 0.16) 0%, rgba(17, 24, 39, 0.9) 75%)`,
                    border: '1px solid rgba(251, 191, 36, 0.35)', borderRadius: 22, padding: '20px 18px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      <div style={{
                        width: 44, height: 44, borderRadius: 14, background: THEME.amberDim,
                        border: '1px solid rgba(251,191,36,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Timer size={22} color={THEME.amber} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: THEME.amber, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                          Swipe Cards · 45 segundos
                        </div>
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 900, color: THEME.text }}>
                          Swipe Sprint Quadrix
                        </h2>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: THEME.textSecondary, lineHeight: 1.5, marginBottom: 14 }}>
                      Arraste para <strong>direita (Certo)</strong>, <strong>esquerda (Errado)</strong> ou <strong>cima (Pular)</strong>. Combos de 3 acertos dão <strong>+3s no relógio</strong> e multiplicador até <strong>x3 XP</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={startSpeedSprint}
                      style={{
                        width: '100%', padding: '14px', borderRadius: 15, border: 'none',
                        background: `linear-gradient(135deg, ${THEME.amber}, #F97316)`,
                        color: '#090D16', fontSize: '0.92rem', fontWeight: 900, cursor: 'pointer',
                        boxShadow: '0 8px 24px rgba(251,191,36,0.28)',
                      }}
                    >
                      Começar Swipe Sprint (45s)
                    </button>
                  </div>
                )}

                <div style={{
                  background: THEME.surface, backdropFilter: 'blur(14px)',
                  border: `1px solid ${THEME.borderStrong}`, borderRadius: 22, padding: '20px 18px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 14, background: THEME.emeraldDim,
                      border: '1px solid rgba(52,211,153,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <RotateCcw size={21} color={THEME.emerald} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: THEME.emerald, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                        Repetição Espaçada (SRS) · {concursoAtivo.nome}
                      </div>
                      <h2 style={{ fontSize: '1.12rem', fontWeight: 900, color: THEME.text }}>
                        {srsVencidosDoCurso.length > 0 ? `${srsVencidosDoCurso.length} cards prontos para revisão` : 'Fila de revisão em dia'}
                      </h2>
                    </div>
                  </div>

                  <p style={{ fontSize: '0.8rem', color: THEME.textSecondary, lineHeight: 1.55, marginBottom: 16 }}>
                    Erros, pulos e tarjetas marcadas para revisão voltam automaticamente nos intervalos de <strong>1d → 3d → 7d → 15d → 30d</strong>.
                  </p>

                  <button
                    type="button"
                    onClick={startReviewSprint}
                    style={{
                      width: '100%', padding: '14px', borderRadius: 15, border: 'none',
                      background: `linear-gradient(135deg, ${THEME.emeraldSolid}, #059669)`,
                      color: '#fff', fontSize: '0.9rem', fontWeight: 800, cursor: 'pointer',
                    }}
                  >
                    {srsVencidosDoCurso.length > 0 ? 'Iniciar Revisão SRS' : 'Revisão Relâmpago (6 cards)'}
                  </button>
                </div>
              </div>
            )}

            {/* ABA 3: SIMULADO QUADRIX */}
            {tab === 'simulado' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, animation: 'intelmeFadeUp 0.25s ease' }}>
                <div style={{
                  background: `linear-gradient(145deg, rgba(56, 189, 248, 0.16) 0%, rgba(17, 24, 39, 0.9) 75%)`,
                  border: '1px solid rgba(56, 189, 248, 0.3)', borderRadius: 22, padding: '20px 18px',
                }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: THEME.sky, textTransform: 'uppercase', letterSpacing: '0.9px', marginBottom: 4 }}>
                    Modo Prova · Instituto Quadrix
                  </div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: THEME.text, marginBottom: 8 }}>
                    Simulado {concursoAtivo.nome}
                  </h2>
                  <p style={{ fontSize: '0.8rem', color: THEME.textSecondary, lineHeight: 1.5, marginBottom: 14 }}>
                    Sorteio inteligente anti-repetição priorizando itens inéditos ou errados. Regra real: <strong>+1</strong> acerto, <strong>-1</strong> erro e <strong>0</strong> em branco.
                  </p>

                  {/* Seletor de tamanho do simulado */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 14 }}>
                    {[
                      { val: 15, label: '15 itens' },
                      { val: 30, label: '30 itens' },
                      { val: 'all', label: `Todos (${quadrixPool.length})` },
                    ].map((opt) => {
                      const active = simuladoSize === opt.val;
                      return (
                        <button
                          key={String(opt.val)}
                          type="button"
                          onClick={() => setSimuladoSize(opt.val)}
                          style={{
                            padding: '9px 6px', borderRadius: 12, cursor: 'pointer',
                            border: `1.5px solid ${active ? THEME.sky : THEME.border}`,
                            background: active ? THEME.skyDim : 'rgba(255,255,255,0.03)',
                            color: active ? THEME.sky : THEME.muted,
                            fontSize: '0.76rem', fontWeight: 800,
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={quadrixPool.length === 0}
                    onClick={startSimulado}
                    style={{
                      width: '100%', padding: '15px', borderRadius: 16, border: 'none',
                      background: `linear-gradient(135deg, ${THEME.sky}, ${THEME.indigoSolid})`,
                      color: '#fff', fontSize: '0.92rem', fontWeight: 800, cursor: 'pointer',
                      boxShadow: '0 8px 24px rgba(56,189,248,0.28)',
                    }}
                  >
                    Iniciar Simulado Quadrix
                  </button>
                </div>

                {/* Histórico de simulados */}
                {simulados.length > 0 && (
                  <div style={{
                    background: THEME.surface, backdropFilter: 'blur(14px)',
                    border: `1px solid ${THEME.border}`, borderRadius: 20, padding: '16px',
                  }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 800, color: THEME.text, marginBottom: 10 }}>
                      Últimos simulados
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {simulados.slice(0, 5).map((s) => (
                        <div key={s.id} style={{
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.03)',
                          border: `1px solid ${THEME.border}`, fontSize: '0.78rem',
                        }}>
                          <div>
                            <div style={{ fontWeight: 700, color: THEME.text }}>
                              {s.acertos}C · {s.erros}E · {s.brancos}B
                            </div>
                            <div style={{ fontSize: '0.68rem', color: THEME.muted }}>
                              {new Date(s.created_at).toLocaleDateString('pt-BR')}
                            </div>
                          </div>
                          <span style={{
                            fontWeight: 900, fontSize: '0.9rem',
                            color: Number(s.pontuacao_liquida) > 0 ? THEME.emerald : THEME.rose,
                          }}>
                            {Number(s.pontuacao_liquida) > 0 ? `+${s.pontuacao_liquida}` : s.pontuacao_liquida} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ABA 4: PROVA DISCURSIVA (Concursos) */}
            {tab === 'discursiva' && isConcurso && (
              <DiscursivaTab
                concurso={concursoAtivo}
                discursivas={discursivasDoConcurso}
                redacoes={redacoesDoConcurso}
                onSaveRedacao={salvarRedacao}
              />
            )}

            {/* ABA 5: LIGA SEMANAL (Rookie → Ivy League) + LOJA DE XP */}
            {tab === 'liga' && (
              <LeagueTab
                perfil={perfil}
                userName={userName}
                streak={streak}
                onUpdateGoals={atualizarMetas}
                onBuyShield={comprarEscudo}
              />
            )}
          </>
        )}
      </div>

      {/* NAVBAR INFERIOR TRANSLÚCIDA (adaptada por tipo de curso) */}
      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: 'rgba(9, 13, 22, 0.86)',
        backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)',
        borderTop: `1px solid ${THEME.borderStrong}`,
        display: 'flex', justifyContent: 'space-around',
        padding: '10px 4px calc(10px + env(safe-area-inset-bottom))',
        zIndex: 50,
      }}>
        {(isConcurso
          ? [
              { id: 'trilhas', label: 'Trilhas', icon: Layers },
              { id: 'revisao', label: 'Revisão', icon: RotateCcw, badge: srsVencidosDoCurso.length },
              { id: 'simulado', label: 'Simulado', icon: ClipboardCheck },
              { id: 'discursiva', label: 'Discursiva', icon: FileText },
              { id: 'liga', label: 'Liga', icon: Trophy },
            ]
          : [
              { id: 'trilhas', label: 'Trilhas', icon: Layers },
              { id: 'revisao', label: 'Revisão', icon: RotateCcw, badge: srsVencidosDoCurso.length },
              { id: 'liga', label: 'Liga', icon: Trophy },
            ]
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              style={{
                position: 'relative', background: 'none', border: 'none', cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                color: active ? (concursoAtivo?.cor || THEME.indigo) : THEME.hint,
                padding: '2px 8px', transition: 'color 0.15s',
              }}
            >
              <Icon size={19} strokeWidth={active ? 2.5 : 2} />
              <span style={{ fontSize: '0.62rem', fontWeight: active ? 800 : 600 }}>{item.label}</span>
              {item.badge > 0 && (
                <span style={{
                  position: 'absolute', top: -2, right: 2,
                  minWidth: 16, height: 16, borderRadius: 99, padding: '0 4px',
                  background: THEME.emeraldSolid, color: '#fff',
                  fontSize: '0.6rem', fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
