import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Check, Undo2, Briefcase, Home } from 'lucide-react';
import { DOPA, EFFORT_META, playTaskVictory, playReturnTick } from '../lib/theme';

const CONFETTI_PARTICLES = Array.from({ length: 18 }).map((_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 70 + (i % 3) * 38;
  const colors = ['#EC4899', '#10B981', '#FBBF24', '#38BDF8', '#8B5CF6', '#F97316'];
  return {
    id: i,
    dx: `${Math.round(Math.cos(angle) * dist)}px`,
    dy: `${Math.round(Math.sin(angle) * dist - 30)}px`,
    rot: `${(i % 2 === 0 ? 1 : -1) * (140 + i * 18)}deg`,
    color: colors[i % colors.length],
    size: 7 + (i % 3) * 3,
  };
});

export default function DrawnTaskCard({ task, onComplete, onReturn }) {
  const totalSeconds = (task.minutos || 5) * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [running, setRunning] = useState(false);
  const [celebrating, setCelebrating] = useState(false);

  const effort = EFFORT_META[task.minutos] || EFFORT_META[5];

  useEffect(() => {
    setSecondsLeft((task.minutos || 5) * 60);
    setRunning(false);
    setCelebrating(false);
  }, [task]);

  useEffect(() => {
    if (!running || celebrating) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, celebrating]);

  function handleDone() {
    if (celebrating) return;
    setRunning(false);
    setCelebrating(true);
    playTaskVictory();
    setTimeout(() => {
      onComplete(task.id);
    }, 760);
  }

  function handleReturn() {
    if (celebrating) return;
    playReturnTick();
    onReturn();
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const progress = (totalSeconds - secondsLeft) / Math.max(1, totalSeconds);
  const ringSize = 128;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div style={{ position: 'relative', animation: 'dopaPop 0.35s ease' }}>
      {/* Confete explosivo na conclusão */}
      {celebrating && (
        <div style={{ position: 'absolute', top: '42%', left: '50%', pointerEvents: 'none', zIndex: 30 }}>
          {CONFETTI_PARTICLES.map((p) => (
            <div
              key={p.id}
              style={{
                position: 'absolute',
                width: p.size,
                height: p.size * 0.65,
                borderRadius: 3,
                backgroundColor: p.color,
                '--dx': p.dx,
                '--dy': p.dy,
                '--rot': p.rot,
                animation: 'dopaConfetti 0.72s cubic-bezier(0.15, 0.8, 0.3, 1) forwards',
              }}
            />
          ))}
        </div>
      )}

      {/* Card da Tarefa Sorteada (voa para Concluídas quando clicar em Feito!) */}
      <div style={{
        background: `linear-gradient(155deg, ${effort.bg} 0%, rgba(17, 22, 38, 0.96) 65%)`,
        backdropFilter: 'blur(18px)',
        border: `2px solid ${celebrating ? DOPA.emerald : effort.border}`,
        borderRadius: 26,
        padding: '22px 20px',
        boxShadow: `0 20px 50px rgba(0,0,0,0.45), 0 0 32px ${effort.bg}`,
        animation: celebrating ? 'dopaFlyOut 0.74s cubic-bezier(0.22, 1, 0.36, 1) forwards' : undefined,
      }}>
        {/* Badges: Número Misterioso + Categoria + Esforço */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <span style={{
            padding: '5px 12px', borderRadius: 99,
            background: 'linear-gradient(135deg, #EC4899, #8B5CF6)',
            color: '#fff', fontSize: '0.82rem', fontWeight: 900, letterSpacing: '0.5px',
          }}>
            #{String(task.numero).padStart(2, '0')}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '4px 10px', borderRadius: 99, fontSize: '0.7rem', fontWeight: 800,
              background: 'rgba(255,255,255,0.06)', color: DOPA.textSecondary,
              border: `1px solid ${DOPA.border}`,
            }}>
              {task.categoria === 'trabalho' ? <Briefcase size={11} color={DOPA.sky} /> : <Home size={11} color={DOPA.pink} />}
              {task.categoria === 'trabalho' ? 'Trabalho' : 'Pessoal'}
            </span>

            <span style={{
              padding: '4px 10px', borderRadius: 99, fontSize: '0.7rem', fontWeight: 800,
              background: effort.bg, color: effort.color, border: `1px solid ${effort.border}`,
            }}>
              {effort.label}
            </span>
          </div>
        </div>

        {/* Título da micro-tarefa revelada */}
        <h2 style={{
          fontSize: '1.22rem', fontWeight: 900, color: DOPA.text,
          lineHeight: 1.4, textAlign: 'center', marginBottom: 18,
        }}>
          {task.titulo}
        </h2>

        {/* Cronômetro Circular Opcional */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ position: 'relative', width: ringSize, height: ringSize, marginBottom: 10 }}>
            <svg width={ringSize} height={ringSize} style={{ transform: 'rotate(-90deg)' }}>
              <circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={secondsLeft === 0 ? DOPA.emerald : effort.color}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 0.8s linear' }}
              />
            </svg>
            <div style={{
              position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ fontSize: '1.45rem', fontWeight: 900, color: DOPA.text, fontVariantNumeric: 'tabular-nums' }}>
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </span>
              <span style={{ fontSize: '0.62rem', color: DOPA.muted, fontWeight: 700, textTransform: 'uppercase' }}>
                {secondsLeft === 0 ? 'Tempo ok!' : running ? 'Foco total' : 'Opcional'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              style={{
                padding: '7px 14px', borderRadius: 11, border: `1px solid ${DOPA.borderStrong}`,
                background: 'rgba(255,255,255,0.06)', color: DOPA.text,
                fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center', gap: 5,
              }}
            >
              {running ? <Pause size={13} /> : <Play size={13} />}
              {running ? 'Pausar' : 'Iniciar timer'}
            </button>

            <button
              type="button"
              onClick={() => { setRunning(false); setSecondsLeft(totalSeconds); }}
              aria-label="Reiniciar timer"
              style={{
                padding: '7px 10px', borderRadius: 11, border: `1px solid ${DOPA.border}`,
                background: 'rgba(255,255,255,0.03)', color: DOPA.muted, cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center',
              }}
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>

        {/* Botões principais: Devolver pra roleta vs Feito! */}
        <div style={{ display: 'grid', gridTemplateColumns: '0.85fr 1.35fr', gap: 10 }}>
          <button
            type="button"
            disabled={celebrating}
            onClick={handleReturn}
            style={{
              padding: '14px 10px', borderRadius: 15, cursor: 'pointer',
              border: `1px solid ${DOPA.borderStrong}`, background: 'rgba(255,255,255,0.04)',
              color: DOPA.textSecondary, fontSize: '0.8rem', fontWeight: 700,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            }}
          >
            <Undo2 size={15} /> Devolver
          </button>

          <button
            type="button"
            disabled={celebrating}
            onClick={handleDone}
            style={{
              padding: '14px 12px', borderRadius: 15, border: 'none', cursor: 'pointer',
              background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
              color: '#fff', fontSize: '0.96rem', fontWeight: 900,
              boxShadow: '0 10px 26px rgba(16, 185, 129, 0.4)',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
            }}
          >
            <Check size={19} strokeWidth={3} /> {celebrating ? 'Concluída!' : 'Feito!'}
          </button>
        </div>
      </div>
    </div>
  );
}
