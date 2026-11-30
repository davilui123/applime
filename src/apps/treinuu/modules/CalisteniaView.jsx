import { useState, useEffect, useRef, useMemo } from 'react';
import {
  CheckCircle2, Lock, Play, Pause, Flame, Clock, X,
  AlertTriangle, ExternalLink, RotateCcw, ChevronRight, Award,
} from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';
import { TR, formatTime, playSetDone, playRestEnd } from '../lib/theme';
import { CALISTHENICS_BRANCHES, EXERCISES_DB } from '../lib/exercisesData';
import ExerciseVisualizer from '../components/ExerciseVisualizer';

export default function CalisteniaView({ user, onDataUpdated }) {
  const [branch, setBranch] = useState('push');
  const [muscleMap, setMuscleMap] = useState({
    peito: 15, costas: 12, core: 20, ombros: 10, bracos: 15, pernas: 10,
  });
  const [exChain, setExChain] = useState(EXERCISES_DB);
  const [previewEx, setPreviewEx] = useState(null);
  const [restSeconds, setRestSeconds] = useState(60);

  // Modo treino ativo
  const [mode, setMode] = useState('list'); // 'list' | 'workout' | 'summary'
  const [currentSet, setCurrentSet] = useState(1);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [restLeft, setRestLeft] = useState(60);
  const [caloriesBurned, setCaloriesBurned] = useState(0);
  const [unlockedNextName, setUnlockedNextName] = useState(null);

  const timerRef = useRef(null);
  const restRef = useRef(null);

  useEffect(() => {
    async function load() {
      if (!user?.id) return;
      const [mapRes, progRes] = await Promise.allSettled([
        supabase.from('treinuu_muscle_map').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('treinuu_exercises_progress').select('exercise_db_name, status').eq('user_id', user.id),
      ]);

      let mMap = mapRes.status === 'fulfilled' ? mapRes.value?.data : null;
      if (!mMap) {
        const def = { user_id: user.id, peito: 15, core: 20, ombros: 10, costas: 12, bracos: 15, pernas: 10 };
        await supabase.from('treinuu_muscle_map').insert(def);
        mMap = def;
      }
      setMuscleMap({
        peito: mMap.peito ?? 15,
        costas: mMap.costas ?? 12,
        core: mMap.core ?? 20,
        ombros: mMap.ombros ?? 10,
        bracos: mMap.bracos ?? 15,
        pernas: mMap.pernas ?? 10,
      });

      const progRows = (progRes.status === 'fulfilled' ? progRes.value?.data : null) || [];
      const dict = progRows.reduce((acc, row) => {
        acc[row.exercise_db_name] = row.status;
        return acc;
      }, {});

      setExChain(
        EXERCISES_DB.map((ex) => ({
          ...ex,
          status: dict[ex.dbName] || ex.defaultStatus,
        })),
      );
    }
    load();
    return () => {
      clearInterval(timerRef.current);
      clearInterval(restRef.current);
    };
  }, [user?.id]);

  const branchExercises = useMemo(
    () => exChain.filter((e) => e.type === branch),
    [exChain, branch],
  );

  function startWorkout(ex) {
    setPreviewEx(ex);
    setMode('workout');
    setCurrentSet(1);
    setElapsedTime(0);
    setIsResting(false);
    setUnlockedNextName(null);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setElapsedTime((s) => s + 1), 1000);
  }

  function finishSet() {
    playSetDone();
    if (currentSet < previewEx.sets) {
      setIsResting(true);
      setRestLeft(restSeconds);
      clearInterval(restRef.current);
      restRef.current = setInterval(() => {
        setRestLeft((prev) => {
          if (prev <= 1) {
            skipRest();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      completeWorkout();
    }
  }

  function skipRest() {
    clearInterval(restRef.current);
    playRestEnd();
    setIsResting(false);
    setCurrentSet((s) => s + 1);
  }

  function abortWorkout() {
    clearInterval(timerRef.current);
    clearInterval(restRef.current);
    setIsResting(false);
    setMode('list');
  }

  async function completeWorkout() {
    clearInterval(timerRef.current);
    clearInterval(restRef.current);

    const mins = Math.max(1, elapsedTime / 60);
    const kcal = Math.max(8, Math.round(((previewEx.met * 3.5 * 78) / 200) * mins));
    setCaloriesBurned(kcal);

    if (user?.id) {
      // Sempre registra no histórico (tanto se for novo quanto se repetir um já concluído!)
      await supabase.from('treinuu_strength_history').insert({
        user_id: user.id,
        exercise_name: previewEx.name,
        sets_completed: previewEx.sets,
        reps_per_set: previewEx.reps,
        duration_seconds: elapsedTime,
        calories_burned: kcal,
      });

      // Atualiza mapa muscular
      const updatedMap = { ...muscleMap };
      Object.entries(previewEx.muscleGains || {}).forEach(([k, gain]) => {
        updatedMap[k] = Math.min(100, (updatedMap[k] || 0) + gain);
      });
      setMuscleMap(updatedMap);
      await supabase.from('treinuu_muscle_map').update(updatedMap).eq('user_id', user.id);

      // Desbloqueia próximo exercício do ramo se era o atual
      if (previewEx.status === 'current') {
        await supabase.from('treinuu_exercises_progress').upsert({
          user_id: user.id,
          exercise_db_name: previewEx.dbName,
          status: 'completed',
        });

        const nextEx = exChain.find((e) => e.type === previewEx.type && e.id > previewEx.id);
        if (nextEx) {
          setUnlockedNextName(nextEx.name);
          await supabase.from('treinuu_exercises_progress').upsert({
            user_id: user.id,
            exercise_db_name: nextEx.dbName,
            status: 'current',
          });
        }

        setExChain((prev) =>
          prev.map((e) => {
            if (e.id === previewEx.id) return { ...e, status: 'completed' };
            if (nextEx && e.id === nextEx.id) return { ...e, status: 'current' };
            return e;
          }),
        );
      }

      onDataUpdated?.();
    }

    setMode('summary');
  }

  // ─── TELA 1: TREINO ATIVO ─────────────────────────────────────────────────
  if (mode === 'workout' && previewEx) {
    return (
      <div style={{ animation: 'trFadeUp 0.25s ease', paddingBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <span style={{
            padding: '5px 11px', borderRadius: 99,
            background: TR.redSoft, border: `1px solid ${TR.redBright}55`,
            color: '#FCA5A5', fontSize: '0.72rem', fontWeight: 800,
          }}>
            EM EXECUÇÃO
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 900, color: TR.silver, fontVariantNumeric: 'tabular-nums' }}>
              {formatTime(elapsedTime)}
            </span>
            <button
              type="button"
              onClick={abortWorkout}
              aria-label="Sair do treino"
              style={{
                width: 32, height: 32, borderRadius: 10, border: `1px solid ${TR.border}`,
                background: TR.elevated, color: TR.steel, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: TR.text, textAlign: 'center', marginBottom: 4 }}>
          {previewEx.name}
        </h2>
        <p style={{ fontSize: '0.76rem', color: TR.steel, textAlign: 'center', marginBottom: 14 }}>
          Meta por série: <strong style={{ color: TR.text }}>{previewEx.isTime ? `${previewEx.reps} segundos` : `${previewEx.reps} repetições`}</strong>
        </p>

        {/* Mini visualizador animado durante o treino */}
        <div style={{ marginBottom: 18 }}>
          <ExerciseVisualizer animType={previewEx.animType} compact />
        </div>

        {/* Contador de Série ou Descanso */}
        <div style={{
          background: TR.surfaceMetal,
          border: `1.5px solid ${isResting ? TR.silver : TR.redBright}`,
          borderRadius: 24,
          padding: '22px 18px',
          textAlign: 'center',
          marginBottom: 16,
          boxShadow: isResting ? 'none' : `0 12px 32px ${TR.redGlow}`,
        }}>
          {isResting ? (
            <>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: TR.steel, letterSpacing: '1px', textTransform: 'uppercase' }}>
                Descanso entre séries
              </span>
              <div style={{ fontSize: '3.2rem', fontWeight: 900, color: TR.text, lineHeight: 1.1, margin: '8px 0 14px', fontVariantNumeric: 'tabular-nums' }}>
                {restLeft}s
              </div>
              <button
                type="button"
                onClick={skipRest}
                style={{
                  width: '100%', padding: '13px', borderRadius: 14, border: `1px solid ${TR.borderMetal}`,
                  background: TR.elevated, color: TR.text, fontSize: '0.86rem', fontWeight: 800, cursor: 'pointer',
                }}
              >
                Pular descanso · Ir para Série {currentSet + 1}
              </button>
            </>
          ) : (
            <>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FCA5A5', letterSpacing: '1px', textTransform: 'uppercase' }}>
                Série Atual
              </span>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 4, margin: '8px 0 18px' }}>
                <span style={{ fontSize: '3.4rem', fontWeight: 900, color: TR.text, lineHeight: 1 }}>{currentSet}</span>
                <span style={{ fontSize: '1.4rem', fontWeight: 800, color: TR.muted }}>/{previewEx.sets}</span>
              </div>
              <button
                type="button"
                onClick={finishSet}
                style={{
                  width: '100%', padding: '15px', borderRadius: 15, border: 'none',
                  background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
                  color: '#FFFFFF', fontSize: '0.96rem', fontWeight: 900, cursor: 'pointer',
                  boxShadow: '0 10px 24px rgba(239, 68, 68, 0.38)',
                }}
              >
                {currentSet < previewEx.sets ? `Concluir Série ${currentSet} ✓` : 'Finalizar Exercício ✓'}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // ─── TELA 2: RESUMO PÓS-TREINO ────────────────────────────────────────────
  if (mode === 'summary' && previewEx) {
    return (
      <div style={{ animation: 'trFadeUp 0.25s ease', textAlign: 'center', paddingTop: 12 }}>
        <div style={{
          background: TR.surfaceMetal,
          border: `1px solid ${TR.redBright}66`,
          borderRadius: 24,
          padding: '26px 20px',
          boxShadow: `0 16px 40px ${TR.redGlow}`,
        }}>
          <div style={{
            width: 60, height: 60, borderRadius: '50%', margin: '0 auto 14px',
            background: 'linear-gradient(135deg, #EF4444, #991B1B)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Award size={30} color="#FFF" />
          </div>

          <h2 style={{ fontSize: '1.3rem', fontWeight: 900, color: TR.text, marginBottom: 4 }}>
            Treino Registrado!
          </h2>
          <p style={{ fontSize: '0.8rem', color: TR.steel, marginBottom: 18 }}>
            {previewEx.name} · {previewEx.sets} séries concluídas
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
            <div style={{ padding: '12px', borderRadius: 14, background: '#0B0C10', border: `1px solid ${TR.border}` }}>
              <Clock size={16} color={TR.silver} style={{ marginBottom: 4 }} />
              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: TR.text }}>{formatTime(elapsedTime)}</div>
              <div style={{ fontSize: '0.68rem', color: TR.muted }}>Duração</div>
            </div>
            <div style={{ padding: '12px', borderRadius: 14, background: '#0B0C10', border: `1px solid ${TR.border}` }}>
              <Flame size={16} color={TR.redBright} style={{ marginBottom: 4 }} />
              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: TR.text }}>{caloriesBurned} kcal</div>
              <div style={{ fontSize: '0.68rem', color: TR.muted }}>Gasto estimado</div>
            </div>
          </div>

          {unlockedNextName && (
            <div style={{
              padding: '10px 12px', borderRadius: 12, marginBottom: 16,
              background: TR.redSoft, border: `1px solid ${TR.redBright}55`,
              color: '#FECACA', fontSize: '0.78rem', fontWeight: 800,
            }}>
              Novo exercício desbloqueado: {unlockedNextName}
            </div>
          )}

          <button
            type="button"
            onClick={() => { setMode('list'); setPreviewEx(null); }}
            style={{
              width: '100%', padding: '14px', borderRadius: 14, border: 'none',
              background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
              color: '#FFF', fontSize: '0.9rem', fontWeight: 900, cursor: 'pointer',
            }}
          >
            Voltar para Calistenia
          </button>
        </div>
      </div>
    );
  }

  // ─── TELA 3: ÁRVORE DE CALISTENIA + MODAL DE PRÉ-VISUALIZAÇÃO ────────────
  return (
    <div style={{ animation: 'trFadeUp 0.25s ease' }}>
      {/* Mapa Muscular Compacto Metálico */}
      <div style={{
        background: TR.surfaceMetal,
        border: `1px solid ${TR.borderMetal}`,
        borderRadius: 20,
        padding: '14px',
        marginBottom: 16,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: '0.76rem', fontWeight: 800, color: TR.silver, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
            Mapa Muscular
          </span>
          <span style={{ fontSize: '0.68rem', color: TR.muted, fontWeight: 700 }}>
            Toque no exercício para ver antes
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          {[
            { id: 'peito', label: 'Peito' },
            { id: 'costas', label: 'Costas' },
            { id: 'core', label: 'Core' },
            { id: 'ombros', label: 'Ombros' },
            { id: 'bracos', label: 'Braços' },
            { id: 'pernas', label: 'Pernas' },
          ].map((m) => {
            const val = muscleMap[m.id] || 0;
            return (
              <div key={m.id} style={{ background: '#0B0C10', borderRadius: 11, padding: '7px 9px', border: `1px solid ${TR.border}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.66rem', marginBottom: 4 }}>
                  <span style={{ color: TR.steel, fontWeight: 700 }}>{m.label}</span>
                  <strong style={{ color: TR.text }}>{val}%</strong>
                </div>
                <div style={{ height: 4, borderRadius: 99, background: '#27272A', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${val}%`, background: 'linear-gradient(90deg, #991B1B, #EF4444)', borderRadius: 99 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filtro dos 4 Ramos */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 14 }}>
        {CALISTHENICS_BRANCHES.map((b) => {
          const active = branch === b.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => setBranch(b.id)}
              style={{
                padding: '9px 4px',
                borderRadius: 12,
                border: `1px solid ${active ? TR.redBright : TR.border}`,
                background: active ? TR.redSoft : TR.surface,
                color: active ? '#FFFFFF' : TR.steel,
                fontSize: '0.73rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {b.label}
            </button>
          );
        })}
      </div>

      {/* Lista de Progressão do Ramo */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {branchExercises.map((ex, idx) => {
          const isCompleted = ex.status === 'completed';
          const isCurrent = ex.status === 'current';
          const isLocked = ex.status === 'locked';

          return (
            <div
              key={ex.id}
              onClick={() => setPreviewEx(ex)}
              style={{
                background: isCurrent ? 'linear-gradient(145deg, rgba(239,68,68,0.14) 0%, #15161D 70%)' : TR.surface,
                border: `1px solid ${isCurrent ? TR.redBright : isCompleted ? 'rgba(16,185,129,0.4)' : TR.border}`,
                borderRadius: 18,
                padding: '13px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                cursor: 'pointer',
                opacity: isLocked ? 0.72 : 1,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 12, flexShrink: 0,
                  background: isCompleted ? 'rgba(16,185,129,0.16)' : isCurrent ? TR.redSoft : '#1C1E26',
                  border: `1px solid ${isCompleted ? '#10B981' : isCurrent ? TR.redBright : TR.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: isCompleted ? '#34D399' : isCurrent ? TR.redBright : TR.muted,
                  fontWeight: 900, fontSize: '0.84rem',
                }}>
                  {isCompleted ? <CheckCircle2 size={18} /> : isLocked ? <Lock size={16} /> : idx + 1}
                </div>

                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 800, color: TR.text }}>
                      {ex.name}
                    </span>
                    {isCurrent && (
                      <span style={{
                        fontSize: '0.58rem', fontWeight: 900, padding: '2px 6px', borderRadius: 99,
                        background: TR.redBright, color: '#FFF', textTransform: 'uppercase',
                      }}>
                        Atual
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: TR.steel, marginTop: 2 }}>
                    {ex.goal} · {ex.muscles.slice(0, 2).join(', ')}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: isCurrent ? '#FCA5A5' : TR.muted, flexShrink: 0 }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 800 }}>Ver</span>
                <ChevronRight size={15} />
              </div>
            </div>
          );
        })}
      </div>

      {/* SHEET DE PRÉ-VISUALIZAÇÃO DO EXERCÍCIO (SEMPRE CARREGA 100% INSTANTÂNEO!) */}
      {previewEx && mode === 'list' && (
        <div
          onClick={() => setPreviewEx(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 120,
            background: 'rgba(0, 0, 0, 0.78)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%', maxWidth: 450, maxHeight: '90vh', overflowY: 'auto',
              background: '#121318',
              borderTop: `1.5px solid ${TR.redBright}80`,
              borderTopLeftRadius: 26, borderTopRightRadius: 26,
              padding: '18px 18px 28px',
              animation: 'trFadeUp 0.22s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
              <div>
                <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#FCA5A5', letterSpacing: '0.8px', textTransform: 'uppercase' }}>
                  Pré-visualização · Meta {previewEx.goal}
                </span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: TR.text, marginTop: 2 }}>
                  {previewEx.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEx(null)}
                style={{
                  width: 34, height: 34, borderRadius: 11, border: `1px solid ${TR.border}`,
                  background: TR.elevated, color: TR.silver, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                }}
              >
                <X size={17} />
              </button>
            </div>

            {/* Demonstração Animada Local (Zero falha!) */}
            <div style={{ marginBottom: 14 }}>
              <ExerciseVisualizer animType={previewEx.animType} />
            </div>

            {/* Músculos ativados */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
              {previewEx.muscles.map((m) => (
                <span
                  key={m}
                  style={{
                    padding: '4px 10px', borderRadius: 99,
                    background: TR.redSoft, border: `1px solid ${TR.redBright}44`,
                    color: '#FECACA', fontSize: '0.7rem', fontWeight: 800,
                  }}
                >
                  {m}
                </span>
              ))}
            </div>

            {/* Passo a passo */}
            <div style={{
              background: '#0B0C10', border: `1px solid ${TR.border}`,
              borderRadius: 16, padding: '12px 14px', marginBottom: 10,
            }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: TR.silver, textTransform: 'uppercase', marginBottom: 8 }}>
                Como executar
              </div>
              <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, color: TR.text, fontSize: '0.78rem', lineHeight: 1.45 }}>
                {previewEx.steps.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </div>

            {/* Erro comum */}
            <div style={{
              background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.28)',
              borderRadius: 14, padding: '10px 12px', marginBottom: 14,
              display: 'flex', alignItems: 'flex-start', gap: 8,
            }}>
              <AlertTriangle size={15} color={TR.amber} style={{ flexShrink: 0, marginTop: 2 }} />
              <span style={{ fontSize: '0.74rem', color: '#FDE68A', lineHeight: 1.4 }}>
                <strong>Atenção:</strong> {previewEx.mistakes}
              </span>
            </div>

            {/* Tempo de descanso + Link vídeo opcional */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ fontSize: '0.7rem', color: TR.steel, fontWeight: 700 }}>Descanso:</span>
                {[45, 60, 90].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setRestSeconds(sec)}
                    style={{
                      padding: '4px 8px', borderRadius: 8,
                      border: `1px solid ${restSeconds === sec ? TR.redBright : TR.border}`,
                      background: restSeconds === sec ? TR.redSoft : '#0B0C10',
                      color: restSeconds === sec ? '#FFF' : TR.muted,
                      fontSize: '0.68rem', fontWeight: 800, cursor: 'pointer',
                    }}
                  >
                    {sec}s
                  </button>
                ))}
              </div>

              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(previewEx.youtubeQuery)}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  fontSize: '0.72rem', fontWeight: 800, color: TR.silver, textDecoration: 'none',
                }}
              >
                Ver vídeo <ExternalLink size={12} />
              </a>
            </div>

            {/* Botão Iniciar */}
            <button
              type="button"
              onClick={() => startWorkout(previewEx)}
              style={{
                width: '100%', padding: '14px', borderRadius: 15, border: 'none',
                background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
                color: '#FFFFFF', fontSize: '0.94rem', fontWeight: 900, cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: '0 10px 26px rgba(239, 68, 68, 0.36)',
              }}
            >
              <Play size={17} fill="#FFFFFF" />
              {previewEx.status === 'locked' ? 'Testar exercício mesmo assim' : 'Iniciar Treino'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
