import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Check, Undo2, Briefcase, Home } from 'lucide-react';
import { DOPA, EFFORT_META, playTaskVictory, playReturnTick } from '../lib/theme';

const CONFETTI_PARTICLES = Array.from({ length: 18 }).map((_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 70 + (i % 3) * 38;
  const colors = ['#2E9B5F', '#65C43E', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899'];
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
  const ringSize = 132;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div style={{ position: 'relative', animation: 'dopaPop 0.32s ease' }}>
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

      {/* Card Branco Limpo da Tarefa Sorteada */}
      <div style={{
        background: '#FFFFFF',
        border: `2px solid ${celebrating ? DOPA.green : DOPA.greenBorder}`,
        borderRadius: 24,
        padding: '20px 18px',
        boxShadow: '0 14px 36px rgba(19, 42, 34, 0.08)',
        animation: celebrating ? 'dopaFlyOut 0.74s cubic-bezier(0.22, 1, 0.36, 1) forwards' : undefined,
      }}>
        {/* Badges: Número + Categoria + Esforço */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <span style={{
            padding: '5px 12px', borderRadius: 99,
            background: 'linear-gradient(135deg, #65C43E, #2E9B5F)',
            color: '#fff', fontSize: '0.82rem', fontWeight: 900, letterSpacing: '0.4px',
          }}>
            #{String(task.numero).padStart(2, '0')}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '4px 10px', borderRadius: 99, fontSize: '0.7rem', fontWeight: 700,
              background: DOPA.surfaceSoft, color: DOPA.textSecondary,
              border: `1px solid ${DOPA.border}`,
            }}>
              {task.categoria === 'trabalho' ? <Briefcase size={11} color={DOPA.sky} /> : <Home size={11} color={DOPA.green} />}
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
          fontSize: '1.18rem', fontWeight: 800, color: DOPA.text,
          lineHeight: 1.38, textAlign: 'center', marginBottom: 18,
        }}>
          {task.titulo}
        </h2>

        {/* Cronômetro Circular Opcional */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ position: 'relative', width: ringSize, height: ringSize, marginBottom: 10 }}>
            <svg width={ringSize} height={ringSize} style={{ transform: 'rotate(-90deg)' }}>
              <circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none" stroke="#E8EFEA" strokeWidth="8" />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={secondsLeft === 0 ? DOPA.green : effort.color}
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
              <span style={{ fontSize: '1.48rem', fontWeight: 900, color: DOPA.text, fontVariantNumeric: 'tabular-nums' }}>
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </span>
              <span style={{ fontSize: '0.62rem', color: DOPA.muted, fontWeight: 700, textTransform: 'uppercase' }}>
                {secondsLeft === 0 ? 'Tempo ok!' : running ? 'Em foco' : 'Opcional'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              style={{
                padding: '7px 14px', borderRadius: 11, border: `1px solid ${DOPA.borderStrong}`,
                background: DOPA.surfaceSoft, color: DOPA.text,
                fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer',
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
                background: '#FFFFFF', color: DOPA.muted, cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center',
              }}
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>

        {/* Botões principais: Devolver vs Feito! */}
        <div style={{ display: 'grid', gridTemplateColumns: '0.85fr 1.35fr', gap: 10 }}>
          <button
            type="button"
            disabled={celebrating}
            onClick={handleReturn}
            style={{
              padding: '13px 10px', borderRadius: 14, cursor: 'pointer',
              border: `1px solid ${DOPA.borderStrong}`, background: DOPA.surfaceSoft,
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
              padding: '13px 12px', borderRadius: 14, border: 'none', cursor: 'pointer',
              background: 'linear-gradient(135deg, #2E9B5F 0%, #1E7A48 100%)',
              color: '#fff', fontSize: '0.94rem', fontWeight: 800,
              boxShadow: '0 8px 20px rgba(46, 155, 95, 0.3)',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
            }}
          >
            <Check size={18} strokeWidth={3} /> {celebrating ? 'Concluída!' : 'Feito!'}
          </button>
        </div>
      </div>
    </div>
  );
}
