import { useState, useEffect } from 'react';
import { Play, Pause, SkipForward, CheckCircle2, Clock, Wind, X } from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';
import { TR, playStretchSwitch, playSetDone } from '../lib/theme';
import { STRETCH_ROUTINES } from '../lib/exercisesData';
import ExerciseVisualizer from '../components/ExerciseVisualizer';

export default function AlongamentoView({ user, onDataUpdated }) {
  const [selectedRoutine, setSelectedRoutine] = useState(null);
  const [activeRoutine, setActiveRoutine] = useState(null);
  const [poseIdx, setPoseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!activeRoutine || paused || finished) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          handleNextPose();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeRoutine, poseIdx, paused, finished]);

  function startRoutine(routine) {
    setSelectedRoutine(null);
    setActiveRoutine(routine);
    setPoseIdx(0);
    setSecondsLeft(routine.poses[0].seconds);
    setPaused(false);
    setFinished(false);
    playStretchSwitch();
  }

  async function handleNextPose() {
    if (!activeRoutine) return;
    if (poseIdx + 1 < activeRoutine.poses.length) {
      const next = poseIdx + 1;
      setPoseIdx(next);
      setSecondsLeft(activeRoutine.poses[next].seconds);
      playStretchSwitch();
    } else {
      playSetDone();
      setFinished(true);
      const totalSec = activeRoutine.poses.reduce((sum, p) => sum + p.seconds, 0);
      if (user?.id) {
        await supabase.from('treinuu_strength_history').insert({
          user_id: user.id,
          exercise_name: `[Alongamento] ${activeRoutine.title}`,
          sets_completed: activeRoutine.poses.length,
          reps_per_set: 1,
          duration_seconds: totalSec,
          calories_burned: Math.round(totalSec / 18),
        });
        onDataUpdated?.();
      }
    }
  }

  // ─── MODO GUIADO ATIVO ────────────────────────────────────────────────────
  if (activeRoutine) {
    if (finished) {
      return (
        <div style={{
          background: TR.surfaceMetal, border: `1px solid ${TR.redBright}66`,
          borderRadius: 24, padding: '28px 20px', textAlign: 'center', animation: 'trFadeUp 0.25s ease',
        }}>
          <div style={{
            width: 58, height: 58, borderRadius: '50%', margin: '0 auto 14px',
            background: 'linear-gradient(135deg, #EF4444, #991B1B)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <CheckCircle2 size={30} color="#FFF" />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: TR.text, marginBottom: 6 }}>
            Alongamento Concluído!
          </h2>
          <p style={{ fontSize: '0.8rem', color: TR.steel, marginBottom: 20 }}>
            {activeRoutine.title} registrado no seu histórico de hoje.
          </p>
          <button
            type="button"
            onClick={() => setActiveRoutine(null)}
            style={{
              width: '100%', padding: '14px', borderRadius: 14, border: 'none',
              background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
              color: '#FFF', fontSize: '0.9rem', fontWeight: 900, cursor: 'pointer',
            }}
          >
            Voltar para Alongamentos
          </button>
        </div>
      );
    }

    const pose = activeRoutine.poses[poseIdx];
    const pct = ((pose.seconds - secondsLeft) / Math.max(1, pose.seconds)) * 100;

    return (
      <div style={{ animation: 'trFadeUp 0.25s ease' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FCA5A5' }}>
            POSTURA {poseIdx + 1} DE {activeRoutine.poses.length}
          </span>
          <button
            type="button"
            onClick={() => setActiveRoutine(null)}
            style={{
              width: 32, height: 32, borderRadius: 10, border: `1px solid ${TR.border}`,
              background: TR.elevated, color: TR.steel, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Barra de progresso da rotina */}
        <div style={{ display: 'flex', gap: 5, marginBottom: 14 }}>
          {activeRoutine.poses.map((p, i) => (
            <div key={p.name} style={{ flex: 1, height: 5, borderRadius: 99, background: '#27272A', overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: i < poseIdx ? '100%' : i === poseIdx ? `${pct}%` : '0%',
                background: TR.redBright,
                transition: 'width 0.8s linear',
              }} />
            </div>
          ))}
        </div>

        <h2 style={{ fontSize: '1.2rem', fontWeight: 900, color: TR.text, textAlign: 'center', marginBottom: 12 }}>
          {pose.name}
        </h2>

        <div style={{ marginBottom: 14 }}>
          <ExerciseVisualizer animType={pose.animType} />
        </div>

        <div style={{
          background: TR.surfaceMetal, border: `1px solid ${TR.borderMetal}`,
          borderRadius: 20, padding: '16px', textAlign: 'center', marginBottom: 14,
        }}>
          <div style={{ fontSize: '2.8rem', fontWeight: 900, color: TR.text, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
            {secondsLeft}s
          </div>
          <p style={{ fontSize: '0.78rem', color: TR.silver, lineHeight: 1.45, marginTop: 10 }}>
            {pose.cue}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            style={{
              padding: '13px', borderRadius: 14, border: `1px solid ${TR.borderMetal}`,
              background: TR.elevated, color: TR.text, fontSize: '0.84rem', fontWeight: 800, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            }}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
            {paused ? 'Retomar' : 'Pausar'}
          </button>

          <button
            type="button"
            onClick={handleNextPose}
            style={{
              padding: '13px', borderRadius: 14, border: 'none',
              background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
              color: '#FFF', fontSize: '0.84rem', fontWeight: 900, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            }}
          >
            <SkipForward size={15} />
            {poseIdx + 1 < activeRoutine.poses.length ? 'Próxima' : 'Concluir'}
          </button>
        </div>
      </div>
    );
  }

  // ─── LISTA DE ROTINAS DE ALONGAMENTO ──────────────────────────────────────
  return (
    <div style={{ animation: 'trFadeUp 0.25s ease', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{
        background: TR.surfaceMetal, border: `1px solid ${TR.borderMetal}`,
        borderRadius: 20, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{
          width: 42, height: 42, borderRadius: 13, background: TR.redSoft,
          border: `1px solid ${TR.redBright}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <Wind size={20} color={TR.redBright} />
        </div>
        <div>
          <div style={{ fontSize: '0.88rem', fontWeight: 900, color: TR.text }}>
            Mobilidade &amp; Alongamento Guiado
          </div>
          <div style={{ fontSize: '0.72rem', color: TR.steel, marginTop: 2 }}>
            Posturas ilustradas com timer automático e aviso sonoro.
          </div>
        </div>
      </div>

      {STRETCH_ROUTINES.map((routine) => {
        const isOpen = selectedRoutine?.id === routine.id;
        return (
          <div
            key={routine.id}
            style={{
              background: TR.surface,
              border: `1px solid ${isOpen ? TR.redBright : TR.border}`,
              borderRadius: 20,
              overflow: 'hidden',
            }}
          >
            <div
              onClick={() => setSelectedRoutine(isOpen ? null : routine)}
              style={{ padding: '15px 16px', cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{
                  fontSize: '0.64rem', fontWeight: 800, color: '#FCA5A5',
                  background: TR.redSoft, padding: '3px 8px', borderRadius: 99,
                }}>
                  {routine.tag}
                </span>
                <span style={{ fontSize: '0.68rem', color: TR.muted, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={12} /> {routine.poses.length} posturas
                </span>
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 900, color: TR.text, margin: '6px 0 3px' }}>
                {routine.title}
              </h3>
              <p style={{ fontSize: '0.74rem', color: TR.steel, lineHeight: 1.4, margin: 0 }}>
                {routine.desc}
              </p>
            </div>

            {isOpen && (
              <div style={{ padding: '0 16px 16px', borderTop: `1px solid ${TR.border}` }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, margin: '12px 0 14px' }}>
                  {routine.poses.map((p, i) => (
                    <div key={p.name} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '8px 10px', borderRadius: 11, background: '#0B0C10', border: `1px solid ${TR.border}`,
                    }}>
                      <span style={{ fontSize: '0.76rem', fontWeight: 700, color: TR.silver }}>
                        {i + 1}. {p.name}
                      </span>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#FCA5A5' }}>
                        {p.seconds}s
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => startRoutine(routine)}
                  style={{
                    width: '100%', padding: '13px', borderRadius: 14, border: 'none',
                    background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
                    color: '#FFF', fontSize: '0.88rem', fontWeight: 900, cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                  }}
                >
                  <Play size={16} fill="#FFF" /> Iniciar Rotina Guiada
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
